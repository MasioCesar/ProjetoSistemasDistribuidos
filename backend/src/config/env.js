import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

loadDotEnv();

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 3001),
  awsRegion: process.env.AWS_REGION || 'us-east-1',
  cognitoUserPoolId: process.env.COGNITO_USER_POOL_ID || '',
  cognitoClientId: process.env.COGNITO_CLIENT_ID || '',
  cognitoClientSecret: process.env.COGNITO_CLIENT_SECRET || '',
  cognitoDomain: process.env.COGNITO_DOMAIN || '',
  cognitoRedirectSignIn: process.env.COGNITO_REDIRECT_SIGN_IN || '',
  cognitoRedirectSignOut: process.env.COGNITO_REDIRECT_SIGN_OUT || '',
  cognitoScopes: splitList(process.env.COGNITO_SCOPES || 'openid,email,profile')
};

/**
 * Checks the critical Cognito variables and returns a list of human-readable
 * problems. Empty array means the config is good enough to talk to Cognito.
 */
export function validateConfig(config = env) {
  const problems = [];

  if (!config.awsRegion) {
    problems.push('AWS_REGION nao definido.');
  }

  if (!config.cognitoUserPoolId) {
    problems.push('COGNITO_USER_POOL_ID nao definido (necessario para validar tokens).');
  }

  if (!config.cognitoClientId) {
    problems.push('COGNITO_CLIENT_ID nao definido (necessario para signup/login).');
  }

  // Social login is optional, but if a domain is set the redirect must exist too.
  if (config.cognitoDomain && !config.cognitoRedirectSignIn) {
    problems.push('COGNITO_DOMAIN definido sem COGNITO_REDIRECT_SIGN_IN (login social nao funcionara).');
  }

  return problems;
}

function loadDotEnv() {
  const envPath = resolve(process.cwd(), '.env');

  if (!existsSync(envPath)) {
    return;
  }

  const content = readFileSync(envPath, 'utf8');

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith('#') || !line.includes('=')) {
      continue;
    }

    const index = line.indexOf('=');
    const key = line.slice(0, index).trim();
    const value = line.slice(index + 1).trim().replace(/^["']|["']$/g, '');

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function splitList(value) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}
