import { createContext, useContext, useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';
import { logout as apiLogout } from '../api/auth';

const AuthContext = createContext(null);
const STORAGE_KEY = 'neonblock_tokens';

/**
 * Build a user object from a decoded Cognito idToken.
 * Cognito stores groups in the `cognito:groups` claim.
 */
function buildUser(decoded) {
  const groups = decoded['cognito:groups'] ?? [];
  return {
    email: decoded.email ?? '',
    name: decoded.name ?? decoded['cognito:username'] ?? 'Usuário',
    sub: decoded.sub ?? '',
    groups,
    role: groups.includes('Admin') ? 'Admin' : 'Trader',
  };
}

export function AuthProvider({ children }) {
  const [user, setUser]     = useState(null);
  const [tokens, setTokens] = useState(null);
  const [loading, setLoading] = useState(true);

  // Rehydrate session from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed  = JSON.parse(raw);
        const decoded = jwtDecode(parsed.idToken);
        const expired = decoded.exp && decoded.exp < Date.now() / 1000;
        if (!expired) {
          setTokens(parsed);
          setUser(buildUser(decoded));
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    } finally {
      setLoading(false);
    }
  }, []);

  /** Called after a successful login or MFA response. */
  function loginWithTokens(tokensData) {
    const decoded = jwtDecode(tokensData.idToken);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tokensData));
    setTokens(tokensData);
    setUser(buildUser(decoded));
  }

  /** Signs out via Cognito then clears local state. */
  async function logout() {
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
  }

  return (
    <AuthContext.Provider value={{ user, tokens, loginWithTokens, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
