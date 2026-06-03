import { createPublicKey, createVerify } from 'node:crypto';
import { forbidden, unauthorized } from '../http/errors.js';

const jwksCache = new Map();

export function createCognitoJwtVerifier({ config, fetchImpl = fetch }) {
  const issuer = `https://cognito-idp.${config.awsRegion}.amazonaws.com/${config.cognitoUserPoolId}`;
  const jwksUrl = `${issuer}/.well-known/jwks.json`;

  return {
    async verify(token) {
      const { header, payload, signature, signedData } = decodeJwt(token);

      if (header.alg !== 'RS256') {
        throw unauthorized('Algoritmo do token nao suportado.');
      }

      const key = await getSigningKey({ jwksUrl, kid: header.kid, fetchImpl });
      const valid = createVerify('RSA-SHA256')
        .update(signedData)
        .verify(createPublicKey({ key, format: 'jwk' }), signature);

      if (!valid) {
        throw unauthorized('Assinatura do token invalida.');
      }

      validateClaims({ payload, issuer, clientId: config.cognitoClientId });
      return normalizeUser(payload);
    }
  };
}

export async function authenticateRequest(req, tokenVerifier) {
  const token = getBearerToken(req);
  return tokenVerifier.verify(token);
}

export function requireGroups(user, allowedGroups) {
  const allowed = allowedGroups.some((group) => user.groups.includes(group));

  if (!allowed) {
    throw forbidden(`Acesso permitido apenas para: ${allowedGroups.join(', ')}.`);
  }
}

function getBearerToken(req) {
  const authorization = req.headers.authorization || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    throw unauthorized('Token Bearer ausente.');
  }

  return match[1];
}

function decodeJwt(token) {
  const parts = token.split('.');

  if (parts.length !== 3) {
    throw unauthorized('JWT invalido.');
  }

  try {
    const [encodedHeader, encodedPayload, encodedSignature] = parts;

    return {
      header: JSON.parse(base64UrlDecode(encodedHeader).toString('utf8')),
      payload: JSON.parse(base64UrlDecode(encodedPayload).toString('utf8')),
      signature: base64UrlDecode(encodedSignature),
      signedData: `${encodedHeader}.${encodedPayload}`
    };
  } catch {
    throw unauthorized('JWT invalido.');
  }
}

async function getSigningKey({ jwksUrl, kid, fetchImpl }) {
  const cached = jwksCache.get(jwksUrl);
  const jwks = cached || await fetchJwks(jwksUrl, fetchImpl);
  const key = jwks.keys.find((item) => item.kid === kid);

  if (key) {
    return key;
  }

  jwksCache.delete(jwksUrl);
  const refreshed = await fetchJwks(jwksUrl, fetchImpl);
  const refreshedKey = refreshed.keys.find((item) => item.kid === kid);

  if (!refreshedKey) {
    throw unauthorized('Chave publica do token nao encontrada.');
  }

  return refreshedKey;
}

async function fetchJwks(jwksUrl, fetchImpl) {
  const response = await fetchImpl(jwksUrl);

  if (!response.ok) {
    throw unauthorized('Nao foi possivel obter chaves publicas do Cognito.');
  }

  const jwks = await response.json();
  jwksCache.set(jwksUrl, jwks);
  return jwks;
}

function validateClaims({ payload, issuer, clientId }) {
  const now = Math.floor(Date.now() / 1000);

  if (payload.iss !== issuer) {
    throw unauthorized('Issuer do token invalido.');
  }

  if (payload.exp && payload.exp <= now) {
    throw unauthorized('Token expirado.');
  }

  if (payload.token_use === 'access' && payload.client_id !== clientId) {
    throw unauthorized('Client ID do access token invalido.');
  }

  if (payload.token_use === 'id' && payload.aud !== clientId) {
    throw unauthorized('Audience do ID token invalida.');
  }

  if (!['access', 'id'].includes(payload.token_use)) {
    throw unauthorized('Tipo de token invalido.');
  }
}

function normalizeUser(payload) {
  const groups = payload['cognito:groups'] || [];

  return {
    sub: payload.sub || '',
    username: payload.username || payload['cognito:username'] || '',
    email: payload.email || '',
    name: payload.name || payload.email || payload.username || '',
    groups,
    role: groups.includes('Admin') ? 'Admin' : 'Trader',
    tokenUse: payload.token_use
  };
}

function base64UrlDecode(value) {
  return Buffer.from(value.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}
