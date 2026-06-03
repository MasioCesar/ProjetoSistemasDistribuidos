import { createContext, useContext, useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';
import { getMe, logout as apiLogout, getHostedUiUrls } from '../api/auth';

const AuthContext = createContext(null);
const STORAGE_KEY = 'neonblock_tokens';

/**
 * Build a user object from a decoded Cognito idToken.
 * Cognito stores groups in the `cognito:groups` claim.
 */
function buildUser(decoded) {
  const groups = decoded['cognito:groups'] ?? [];
  const username = decoded['cognito:username'] ?? '';
  // Federated users have a provider-prefixed username (e.g. "google_1234").
  // Prefer name → email → a friendly provider label over showing that raw id.
  const provider = username.split('_')[0];
  const friendlyProvider =
    provider === 'google'   ? 'Conta Google'   :
    provider === 'facebook' ? 'Conta Facebook' : '';

  // Federated users carry an `identities` claim and a provider-prefixed username.
  const federated =
    Boolean(decoded.identities?.length) || /^(google|facebook)_/i.test(username);

  return {
    email: decoded.email ?? '',
    name: decoded.name || decoded.email || friendlyProvider || username || 'Usuário',
    sub: decoded.sub ?? '',
    groups,
    role: groups.includes('Admin') ? 'Admin' : 'Trader',
    federated,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser]     = useState(null);
  const [tokens, setTokens] = useState(null);
  const [loading, setLoading] = useState(true);

  // Rehydrate session from localStorage on mount
  useEffect(() => {
    async function restoreSession() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed  = JSON.parse(raw);
          const decoded = jwtDecode(parsed.idToken);
          const expired = decoded.exp && decoded.exp < Date.now() / 1000;
          if (!expired) {
            setTokens(parsed);
            // /auth/me validates the token server-side; identity (name/email)
            // comes from the idToken, since the access token lacks those claims.
            await getMe(parsed.accessToken);
            setUser(buildUser(decoded));
          } else {
            localStorage.removeItem(STORAGE_KEY);
          }
        }
      } catch {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            setUser(buildUser(jwtDecode(parsed.idToken)));
          }
        } catch {
          localStorage.removeItem(STORAGE_KEY);
        }
      } finally {
        setLoading(false);
      }
    }

    restoreSession();
  }, []);

  /** Called after a successful login or MFA response. */
  async function loginWithTokens(tokensData) {
    const decoded = jwtDecode(tokensData.idToken);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tokensData));
    setTokens(tokensData);
    // Validate the session server-side, but always display from the idToken.
    try {
      await getMe(tokensData.accessToken);
    } catch { /* token still usable client-side; display from idToken */ }
    setUser(buildUser(decoded));
  }

  /**
   * Signs out: revokes tokens at Cognito and clears local state. For federated
   * users (Google/Facebook) we also redirect through the Hosted UI /logout to
   * end the Cognito session cookie — otherwise the next social login would skip
   * authentication. Returns true when it redirected (caller should not navigate).
   */
  async function logout() {
    const wasFederated = user?.federated;

    if (tokens?.accessToken) {
      try {
        await apiLogout({
          accessToken:  tokens.accessToken,
          refreshToken: tokens.refreshToken,
        });
      } catch { /* silent fail — clear state regardless */ }
    }
    localStorage.removeItem(STORAGE_KEY);
    setTokens(null);
    setUser(null);

    if (wasFederated) {
      try {
        const res = await getHostedUiUrls();
        if (res.status === 200 && res.data?.logoutUrl) {
          window.location.assign(res.data.logoutUrl);
          return true; // leaving the SPA; caller should not navigate
        }
      } catch { /* fall through to local logout */ }
    }

    return false;
  }

  return (
    <AuthContext.Provider value={{ user, tokens, loginWithTokens, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
