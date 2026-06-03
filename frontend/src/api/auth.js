import axios from 'axios';

/**
 * Axios instance pointing to the backend.
 * validateStatus: false makes Axios NEVER throw on HTTP errors —
 * we handle every status code manually in each caller.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001',
  headers: { 'Content-Type': 'application/json' },
  validateStatus: () => true, // never throw; let callers inspect res.status
});

// ── Auth ─────────────────────────────────────────────────────────────────────

/** POST /auth/signup  →  201 SignUpResponse | 400 ErrorResponse */
export const signUp = ({ email, password, name }) =>
  api.post('/auth/signup', { email, password, name });

/** POST /auth/confirm-signup  →  200 ConfirmSignUpResponse | 400 ErrorResponse */
export const confirmSignUp = ({ email, code }) =>
  api.post('/auth/confirm-signup', { email, code });

/** POST /auth/resend-code  →  200 { delivery } | 400 ErrorResponse */
export const resendConfirmationCode = ({ email }) =>
  api.post('/auth/resend-code', { email });

/**
 * POST /auth/login
 * 200 AuthTokensResponse | 202 MfaChallengeResponse | 400 | 401 ErrorResponse
 */
export const login = ({ email, password }) =>
  api.post('/auth/login', { email, password });

/**
 * POST /auth/respond-to-mfa
 * 200 AuthTokensResponse | 400 ErrorResponse
 */
export const respondToMfa = ({ email, code, session, challengeName }) =>
  api.post('/auth/respond-to-mfa', { email, code, session, challengeName });

export const exchangeOAuthCode = ({ code, redirectUri }) =>
  api.post('/auth/oauth/token', { code, redirectUri });

/** POST /auth/mfa/associate  →  200 { secretCode } | 400 ErrorResponse */
export const startMfaSetup = (accessToken) =>
  api.post('/auth/mfa/associate', { accessToken });

/** POST /auth/mfa/verify  →  200 { mfaEnabled } | 400 ErrorResponse */
export const confirmMfaSetup = ({ accessToken, code }) =>
  api.post('/auth/mfa/verify', { accessToken, code });

/** POST /auth/forgot-password  →  200 | 400 ErrorResponse */
export const forgotPassword = ({ email }) =>
  api.post('/auth/forgot-password', { email });

/** POST /auth/confirm-forgot-password  →  200 | 400 ErrorResponse */
export const confirmForgotPassword = ({ email, code, newPassword }) =>
  api.post('/auth/confirm-forgot-password', { email, code, newPassword });

/** POST /auth/logout  →  200 LogoutResponse | 400 ErrorResponse */
export const logout = ({ accessToken, refreshToken }) =>
  api.post('/auth/logout', { accessToken, refreshToken });

// ── System ───────────────────────────────────────────────────────────────────

/** GET /auth/config  →  200 AuthConfigResponse */
export const getAuthConfig = () => api.get('/auth/config');

/** GET /auth/hosted-ui-urls  →  200 HostedUiUrlsResponse | 400 ErrorResponse */
export const getHostedUiUrls = () => api.get('/auth/hosted-ui-urls');

/** GET /health  →  200 HealthResponse */
export const healthCheck = () => api.get('/health');

export const getMe = (accessToken) =>
  api.get('/auth/me', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

export const getSecuritySummary = (accessToken) =>
  api.get('/admin/security-summary', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

export const getSecurityLogs = (accessToken) =>
  api.get('/admin/security-logs', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
