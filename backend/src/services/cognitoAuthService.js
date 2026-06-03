import { createHmac } from 'node:crypto';
import {
  CognitoIdentityProviderClient,
  SignUpCommand,
  ConfirmSignUpCommand,
  InitiateAuthCommand,
  RespondToAuthChallengeCommand,
  ResendConfirmationCodeCommand,
  AssociateSoftwareTokenCommand,
  VerifySoftwareTokenCommand,
  SetUserMFAPreferenceCommand,
  ForgotPasswordCommand,
  ConfirmForgotPasswordCommand,
  GlobalSignOutCommand,
  RevokeTokenCommand
} from '@aws-sdk/client-cognito-identity-provider';
import { badRequest, unauthorized } from '../http/errors.js';

export function createCognitoAuthService({ config, client }) {
  const cognitoClient = client || new CognitoIdentityProviderClient({ region: config.awsRegion });

  return {
    async signUp({ email, password, name }) {
      const response = await sendCognito(cognitoClient, new SignUpCommand({
        ClientId: config.cognitoClientId,
        SecretHash: getSecretHash(config, email),
        Username: email,
        Password: password,
        UserAttributes: toUserAttributes({ email, name })
      }));

      return {
        userSub: response.UserSub,
        confirmed: response.UserConfirmed,
        delivery: response.CodeDeliveryDetails
      };
    },

    async confirmSignUp({ email, code }) {
      await sendCognito(cognitoClient, new ConfirmSignUpCommand({
        ClientId: config.cognitoClientId,
        SecretHash: getSecretHash(config, email),
        Username: email,
        ConfirmationCode: code
      }));

      return { confirmed: true };
    },

    async resendConfirmationCode({ email }) {
      const response = await sendCognito(cognitoClient, new ResendConfirmationCodeCommand({
        ClientId: config.cognitoClientId,
        SecretHash: getSecretHash(config, email),
        Username: email
      }));

      return { delivery: response.CodeDeliveryDetails };
    },

    async login({ email, password }) {
      const response = await sendCognito(cognitoClient, new InitiateAuthCommand({
        AuthFlow: 'USER_PASSWORD_AUTH',
        ClientId: config.cognitoClientId,
        AuthParameters: {
          USERNAME: email,
          PASSWORD: password,
          ...secretHashParameter(config, email)
        }
      }));

      if (response.ChallengeName) {
        return {
          challengeName: response.ChallengeName,
          session: response.Session,
          parameters: response.ChallengeParameters || {}
        };
      }

      return mapAuthResult(response.AuthenticationResult);
    },

    async startMfaSetup({ accessToken }) {
      const response = await sendCognito(cognitoClient, new AssociateSoftwareTokenCommand({
        AccessToken: accessToken
      }));

      return { secretCode: response.SecretCode };
    },

    async confirmMfaSetup({ accessToken, code, deviceName }) {
      const verification = await sendCognito(cognitoClient, new VerifySoftwareTokenCommand({
        AccessToken: accessToken,
        UserCode: code,
        FriendlyDeviceName: deviceName || 'Authenticator'
      }));

      if (verification.Status !== 'SUCCESS') {
        throw badRequest('Nao foi possivel verificar o codigo TOTP.');
      }

      await sendCognito(cognitoClient, new SetUserMFAPreferenceCommand({
        AccessToken: accessToken,
        SoftwareTokenMfaSettings: { Enabled: true, PreferredMfa: true }
      }));

      return { mfaEnabled: true };
    },

    async respondToMfa({ email, code, session, challengeName }) {
      const mfaCodeField = challengeName === 'SMS_MFA' ? 'SMS_MFA_CODE' : 'SOFTWARE_TOKEN_MFA_CODE';
      const response = await sendCognito(cognitoClient, new RespondToAuthChallengeCommand({
        ClientId: config.cognitoClientId,
        ChallengeName: challengeName,
        Session: session,
        ChallengeResponses: {
          USERNAME: email,
          [mfaCodeField]: code,
          ...secretHashParameter(config, email)
        }
      }));

      return mapAuthResult(response.AuthenticationResult);
    },

    async exchangeOAuthCode({ code, redirectUri }) {
      if (!config.cognitoDomain) {
        throw badRequest('Configure COGNITO_DOMAIN para usar OAuth.');
      }

      const tokenUrl = new URL('/oauth2/token', config.cognitoDomain);
      const params = new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: config.cognitoClientId,
        code,
        redirect_uri: redirectUri
      });

      const headers = {
        'Content-Type': 'application/x-www-form-urlencoded'
      };

      if (config.cognitoClientSecret) {
        headers.Authorization = `Basic ${Buffer.from(`${config.cognitoClientId}:${config.cognitoClientSecret}`).toString('base64')}`;
      }

      const response = await fetch(tokenUrl, {
        method: 'POST',
        headers,
        body: params
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw badRequest(data.error_description || data.error || 'Nao foi possivel trocar code por tokens.');
      }

      return {
        accessToken: data.access_token,
        idToken: data.id_token,
        refreshToken: data.refresh_token,
        expiresIn: data.expires_in,
        tokenType: data.token_type
      };
    },

    async forgotPassword({ email }) {
      const response = await sendCognito(cognitoClient, new ForgotPasswordCommand({
        ClientId: config.cognitoClientId,
        SecretHash: getSecretHash(config, email),
        Username: email
      }));

      return {
        delivery: response.CodeDeliveryDetails
      };
    },

    async confirmForgotPassword({ email, code, newPassword }) {
      await sendCognito(cognitoClient, new ConfirmForgotPasswordCommand({
        ClientId: config.cognitoClientId,
        SecretHash: getSecretHash(config, email),
        Username: email,
        ConfirmationCode: code,
        Password: newPassword
      }));

      return { passwordChanged: true };
    },

    async logout({ accessToken, refreshToken }) {
      if (accessToken) {
        await sendCognito(cognitoClient, new GlobalSignOutCommand({ AccessToken: accessToken }));
      }

      if (refreshToken) {
        await sendCognito(cognitoClient, new RevokeTokenCommand({
          ClientId: config.cognitoClientId,
          ClientSecret: config.cognitoClientSecret || undefined,
          Token: refreshToken
        }));
      }

      return { loggedOut: true };
    }
  };
}

function toUserAttributes({ email, name }) {
  const attributes = [{ Name: 'email', Value: email }];

  if (name) {
    attributes.push({ Name: 'name', Value: name });
  }

  return attributes;
}

function mapAuthResult(result = {}) {
  return {
    accessToken: result.AccessToken,
    idToken: result.IdToken,
    refreshToken: result.RefreshToken,
    expiresIn: result.ExpiresIn,
    tokenType: result.TokenType
  };
}

function secretHashParameter(config, username) {
  const secretHash = getSecretHash(config, username);
  return secretHash ? { SECRET_HASH: secretHash } : {};
}

function getSecretHash(config, username) {
  if (!config.cognitoClientSecret) {
    return undefined;
  }

  return createHmac('sha256', config.cognitoClientSecret)
    .update(`${username}${config.cognitoClientId}`)
    .digest('base64');
}

async function sendCognito(client, command) {
  try {
    return await client.send(command);
  } catch (error) {
    throw mapCognitoError(error);
  }
}

function mapCognitoError(error) {
  const code = error.name || error.Code || 'CognitoError';

  if (code === 'NotAuthorizedException' || code === 'UserNotFoundException') {
    return unauthorized('Email ou senha invalidos.');
  }

  if (code === 'UsernameExistsException') {
    return badRequest('Usuario ja cadastrado.');
  }

  if (code === 'CodeMismatchException') {
    return badRequest('Codigo invalido.');
  }

  if (code === 'ExpiredCodeException') {
    return badRequest('Codigo expirado.');
  }

  if (code === 'InvalidPasswordException') {
    return badRequest('Senha nao atende a politica configurada.');
  }

  if (code === 'InvalidParameterException') {
    return badRequest(error.message || 'Parametro invalido para o Cognito.');
  }

  if (code === 'EnableSoftwareTokenMFAException') {
    return badRequest('Codigo TOTP invalido. Use o codigo atual do aplicativo.');
  }

  if (code === 'ConcurrentModificationException') {
    return badRequest('Cadastro de MFA em andamento. Recarregue a pagina e tente novamente.');
  }

  if (code === 'LimitExceededException') {
    return badRequest('Muitas tentativas. Aguarde alguns instantes e tente novamente.');
  }

  return error;
}
