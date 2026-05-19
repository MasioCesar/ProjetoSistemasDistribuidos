import { createHmac } from 'node:crypto';
import {
  CognitoIdentityProviderClient,
  SignUpCommand,
  ConfirmSignUpCommand,
  InitiateAuthCommand,
  RespondToAuthChallengeCommand,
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

  return error;
}
