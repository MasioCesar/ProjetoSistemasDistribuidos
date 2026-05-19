import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

const config = {
  awsRegion: 'us-east-1',
  cognitoUserPoolId: 'us-east-1_TEST',
  cognitoClientId: 'client-test',
  cognitoDomain: 'https://test.auth.us-east-1.amazoncognito.com',
  cognitoRedirectSignIn: 'http://localhost:3000/auth/callback',
  cognitoRedirectSignOut: 'http://localhost:3000/',
  cognitoScopes: ['openid', 'email', 'profile']
};

test('GET /health retorna status ok', async () => {
  await withServer(createFakeService(), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/health`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body, { status: 'ok' });
  });
});

test('GET /auth/config retorna configuracao publica do Cognito', async () => {
  await withServer(createFakeService(), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/auth/config`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.region, 'us-east-1');
    assert.equal(body.clientId, 'client-test');
    assert.deepEqual(body.scopes, ['openid', 'email', 'profile']);
  });
});

test('GET /openapi.json retorna contrato OpenAPI', async () => {
  await withServer(createFakeService(), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/openapi.json`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.openapi, '3.0.3');
    assert.ok(body.paths['/auth/login']);
    assert.ok(body.components.schemas.LoginRequest);
  });
});

test('GET /docs retorna Swagger UI', async () => {
  await withServer(createFakeService(), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/docs`);
    const body = await response.text();

    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.match(body, /SwaggerUIBundle/);
    assert.match(body, /\/openapi\.json/);
  });
});

test('GET /auth/hosted-ui-urls retorna URLs para login social e logout', async () => {
  await withServer(createFakeService(), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/auth/hosted-ui-urls`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.match(body.authorizationUrl, /oauth2\/authorize/);
    assert.match(body.authorizationUrl, /response_type=code/);
    assert.match(body.logoutUrl, /\/logout/);
  });
});

test('POST /auth/signup valida campos obrigatorios', async () => {
  await withServer(createFakeService(), async (baseUrl) => {
    const response = await postJson(`${baseUrl}/auth/signup`, { email: 'aluno@example.com' });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.match(body.error, /password/);
  });
});

test('POST /auth/signup cadastra usuario', async () => {
  await withServer(createFakeService(), async (baseUrl) => {
    const response = await postJson(`${baseUrl}/auth/signup`, {
      email: 'aluno@example.com',
      password: 'SenhaForte123!',
      name: 'Aluno'
    });
    const body = await response.json();

    assert.equal(response.status, 201);
    assert.equal(body.confirmed, false);
    assert.equal(body.delivery.DeliveryMedium, 'EMAIL');
  });
});

test('POST /auth/login retorna tokens quando nao existe desafio MFA', async () => {
  await withServer(createFakeService(), async (baseUrl) => {
    const response = await postJson(`${baseUrl}/auth/login`, {
      email: 'aluno@example.com',
      password: 'SenhaForte123!'
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.accessToken, 'access-token');
    assert.equal(body.idToken, 'id-token');
  });
});

test('POST /auth/login retorna 202 quando Cognito exige MFA', async () => {
  await withServer(createFakeService({ mfaRequired: true }), async (baseUrl) => {
    const response = await postJson(`${baseUrl}/auth/login`, {
      email: 'mfa@example.com',
      password: 'SenhaForte123!'
    });
    const body = await response.json();

    assert.equal(response.status, 202);
    assert.equal(body.challengeName, 'SOFTWARE_TOKEN_MFA');
    assert.equal(body.session, 'mfa-session');
  });
});

test('POST /auth/respond-to-mfa retorna tokens apos desafio', async () => {
  await withServer(createFakeService({ mfaRequired: true }), async (baseUrl) => {
    const response = await postJson(`${baseUrl}/auth/respond-to-mfa`, {
      email: 'mfa@example.com',
      code: '123456',
      session: 'mfa-session',
      challengeName: 'SOFTWARE_TOKEN_MFA'
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.accessToken, 'access-token-after-mfa');
  });
});

test('POST /auth/logout aceita accessToken ou refreshToken', async () => {
  await withServer(createFakeService(), async (baseUrl) => {
    const response = await postJson(`${baseUrl}/auth/logout`, { refreshToken: 'refresh-token' });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.loggedOut, true);
  });
});

function createFakeService({ mfaRequired = false } = {}) {
  return {
    async signUp() {
      return {
        userSub: 'user-sub',
        confirmed: false,
        delivery: {
          DeliveryMedium: 'EMAIL',
          Destination: 'a***@example.com'
        }
      };
    },
    async confirmSignUp() {
      return { confirmed: true };
    },
    async login() {
      if (mfaRequired) {
        return {
          challengeName: 'SOFTWARE_TOKEN_MFA',
          session: 'mfa-session',
          parameters: {}
        };
      }

      return {
        accessToken: 'access-token',
        idToken: 'id-token',
        refreshToken: 'refresh-token',
        expiresIn: 3600,
        tokenType: 'Bearer'
      };
    },
    async respondToMfa() {
      return {
        accessToken: 'access-token-after-mfa',
        idToken: 'id-token-after-mfa',
        refreshToken: 'refresh-token',
        expiresIn: 3600,
        tokenType: 'Bearer'
      };
    },
    async forgotPassword() {
      return { delivery: { DeliveryMedium: 'EMAIL' } };
    },
    async confirmForgotPassword() {
      return { passwordChanged: true };
    },
    async logout() {
      return { loggedOut: true };
    }
  };
}

async function withServer(authService, callback) {
  const app = createApp({ authService, config });

  await new Promise((resolve) => app.listen(0, resolve));

  const { port } = app.address();

  try {
    await callback(`http://localhost:${port}`);
  } finally {
    await new Promise((resolve) => app.close(resolve));
  }
}

function postJson(url, body) {
  return fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });
}
