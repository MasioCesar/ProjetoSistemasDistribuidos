import { createServer } from 'node:http';
import { parseJsonBody, sendHtml, sendJson } from './http/http.js';
import { createAuthController } from './controllers/authController.js';
import { createOpenApiSpec, createSwaggerHtml } from './docs/openapi.js';

export function createApp({ authService, config }) {
  const authController = createAuthController({ authService, config });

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
        'POST /auth/signup': () => authController.signUp(body),
        'POST /auth/confirm-signup': () => authController.confirmSignUp(body),
        'POST /auth/login': () => authController.login(body),
        'POST /auth/respond-to-mfa': () => authController.respondToMfa(body),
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

      return sendJson(res, statusCode, { error: message });
    }
  });
}
