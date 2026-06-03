import test from 'node:test';
import assert from 'node:assert/strict';
import { validateConfig } from '../src/config/env.js';

test('validateConfig aceita configuracao completa', () => {
  const problems = validateConfig({
    awsRegion: 'us-east-1',
    cognitoUserPoolId: 'us-east-1_TEST',
    cognitoClientId: 'client-test',
    cognitoDomain: 'https://test.auth.us-east-1.amazoncognito.com',
    cognitoRedirectSignIn: 'http://localhost:3000/auth/callback'
  });

  assert.deepEqual(problems, []);
});

test('validateConfig acusa variaveis criticas ausentes', () => {
  const problems = validateConfig({
    awsRegion: '',
    cognitoUserPoolId: '',
    cognitoClientId: ''
  });

  assert.equal(problems.length, 3);
  assert.ok(problems.some((p) => /AWS_REGION/.test(p)));
  assert.ok(problems.some((p) => /COGNITO_USER_POOL_ID/.test(p)));
  assert.ok(problems.some((p) => /COGNITO_CLIENT_ID/.test(p)));
});

test('validateConfig exige redirect quando ha dominio de login social', () => {
  const problems = validateConfig({
    awsRegion: 'us-east-1',
    cognitoUserPoolId: 'us-east-1_TEST',
    cognitoClientId: 'client-test',
    cognitoDomain: 'https://test.auth.us-east-1.amazoncognito.com',
    cognitoRedirectSignIn: ''
  });

  assert.equal(problems.length, 1);
  assert.match(problems[0], /COGNITO_REDIRECT_SIGN_IN/);
});
