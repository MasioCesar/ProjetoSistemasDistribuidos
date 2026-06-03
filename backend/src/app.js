import { createServer } from 'node:http';
import { parseJsonBody, sendHtml, sendJson } from './http/http.js';
import { createAuthController } from './controllers/authController.js';
import { createProtectedController } from './controllers/protectedController.js';
import { authenticateRequest, createCognitoJwtVerifier, requireGroups } from './auth/cognitoJwtVerifier.js';
import { createOpenApiSpec, createSwaggerHtml } from './docs/openapi.js';

export function createApp({ authService, config, tokenVerifier }) {
  const authController = createAuthController({ authService, config });
  const protectedController = createProtectedController();
  const verifier = tokenVerifier || createCognitoJwtVerifier({ config });

  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const routeKey = `${req.method} ${url.pathname}`;

      if (req.method === 'OPTIONS') {
        return sendJson(res, 204, null);
      }

      if (routeKey === 'GET /health') {
        return sendJson(res, 200, { status: 'ok' });
      }

      if (routeKey === 'GET /openapi.json') {
        return sendJson(res, 200, createOpenApiSpec(config));
      }

      if (routeKey === 'GET /docs') {
        return sendHtml(res, 200, createSwaggerHtml());
      }

      const body = await parseJsonBody(req);

      const routes = {
        'GET /auth/config': () => authController.config(),
        'GET /auth/hosted-ui-urls': () => authController.hostedUiUrls(),
        'GET /auth/me': async () => protectedController.me(await authenticateRequest(req, verifier)),
        'GET /admin/security-summary': async () => {
          const user = await authenticateRequest(req, verifier);
          requireGroups(user, ['Admin']);
          return protectedController.securitySummary();
        },
        'GET /admin/security-logs': async () => {
          const user = await authenticateRequest(req, verifier);
          requireGroups(user, ['Admin']);
          return protectedController.securityLogs();
        },
        'POST /auth/signup': () => authController.signUp(body),
        'POST /auth/confirm-signup': () => authController.confirmSignUp(body),
        'POST /auth/resend-code': () => authController.resendConfirmationCode(body),
        'POST /auth/login': () => authController.login(body),
        'POST /auth/respond-to-mfa': () => authController.respondToMfa(body),
        'POST /auth/mfa/associate': () => authController.startMfaSetup(body),
        'POST /auth/mfa/verify': () => authController.confirmMfaSetup(body),
        'POST /auth/oauth/token': () => authController.exchangeOAuthCode(body),
        'POST /auth/forgot-password': () => authController.forgotPassword(body),
        'POST /auth/confirm-forgot-password': () => authController.confirmForgotPassword(body),
        'POST /auth/logout': () => authController.logout(body)
      };

      const handler = routes[routeKey];

      if (!handler) {
        return sendJson(res, 404, { error: 'Rota nao encontrada.' });
      }

      const result = await handler();
      return sendJson(res, result.statusCode, result.body);
    } catch (error) {
      const statusCode = error.statusCode || 500;
      const message = statusCode === 500 ? 'Erro interno no servidor.' : error.message;

      if (statusCode === 500) {
        // Surface the real cause in the server console for debugging.
        console.error('[500]', req.method, req.url, '-', error.name || 'Error', error.message);
      }

      return sendJson(res, statusCode, { error: message });
    }
  });
}
