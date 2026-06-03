import { badRequest } from '../http/errors.js';
import { requireFields } from '../utils/validation.js';

export function createAuthController({ authService, config }) {
  return {
    config() {
      return {
        statusCode: 200,
        body: {
          region: config.awsRegion,
          userPoolId: config.cognitoUserPoolId,
          clientId: config.cognitoClientId,
          domain: config.cognitoDomain,
          redirectSignIn: config.cognitoRedirectSignIn,
          redirectSignOut: config.cognitoRedirectSignOut,
          scopes: config.cognitoScopes
        }
      };
    },

    hostedUiUrls() {
      if (!config.cognitoDomain || !config.cognitoClientId || !config.cognitoRedirectSignIn) {
        throw badRequest('Configure COGNITO_DOMAIN, COGNITO_CLIENT_ID e COGNITO_REDIRECT_SIGN_IN.');
      }

      const authUrl = new URL('/oauth2/authorize', config.cognitoDomain);
      authUrl.searchParams.set('client_id', config.cognitoClientId);
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('scope', config.cognitoScopes.join(' '));
      authUrl.searchParams.set('redirect_uri', config.cognitoRedirectSignIn);

      const logoutUrl = new URL('/logout', config.cognitoDomain);
      logoutUrl.searchParams.set('client_id', config.cognitoClientId);
      logoutUrl.searchParams.set('logout_uri', config.cognitoRedirectSignOut || config.cognitoRedirectSignIn);

      return {
        statusCode: 200,
        body: {
          authorizationUrl: authUrl.toString(),
          logoutUrl: logoutUrl.toString()
        }
      };
    },

    async signUp(body) {
      requireFields(body, ['email', 'password']);
      const result = await authService.signUp(body);

      return {
        statusCode: 201,
        body: result
      };
    },

    async confirmSignUp(body) {
      requireFields(body, ['email', 'code']);
      const result = await authService.confirmSignUp(body);

      return {
        statusCode: 200,
        body: result
      };
    },

    async resendConfirmationCode(body) {
      requireFields(body, ['email']);
      const result = await authService.resendConfirmationCode(body);

      return {
        statusCode: 200,
        body: result
      };
    },

    async login(body) {
      requireFields(body, ['email', 'password']);
      const result = await authService.login(body);
      const statusCode = result.challengeName ? 202 : 200;

      return {
        statusCode,
        body: result
      };
    },

    async startMfaSetup(body) {
      requireFields(body, ['accessToken']);
      const result = await authService.startMfaSetup(body);

      return {
        statusCode: 200,
        body: result
      };
    },

    async confirmMfaSetup(body) {
      requireFields(body, ['accessToken', 'code']);
      const result = await authService.confirmMfaSetup(body);

      return {
        statusCode: 200,
        body: result
      };
    },

    async respondToMfa(body) {
      requireFields(body, ['email', 'code', 'session', 'challengeName']);
      const result = await authService.respondToMfa(body);

      return {
        statusCode: 200,
        body: result
      };
    },

    async exchangeOAuthCode(body) {
      requireFields(body, ['code', 'redirectUri']);
      const result = await authService.exchangeOAuthCode(body);

      return {
        statusCode: 200,
        body: result
      };
    },

    async forgotPassword(body) {
      requireFields(body, ['email']);
      const result = await authService.forgotPassword(body);

      return {
        statusCode: 200,
        body: result
      };
    },

    async confirmForgotPassword(body) {
      requireFields(body, ['email', 'code', 'newPassword']);
      const result = await authService.confirmForgotPassword(body);

      return {
        statusCode: 200,
        body: result
      };
    },

    async logout(body) {
      if (!body.accessToken && !body.refreshToken) {
        throw badRequest('Informe accessToken ou refreshToken.');
      }

      const result = await authService.logout(body);

      return {
        statusCode: 200,
        body: result
      };
    }
  };
}
