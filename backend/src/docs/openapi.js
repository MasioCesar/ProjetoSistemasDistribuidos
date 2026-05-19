export function createOpenApiSpec(config) {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Projeto Sistemas Distribuidos - Auth API',
      version: '1.0.0',
      description: 'API de autenticacao integrada ao Amazon Cognito.'
    },
    servers: [
      {
        url: `http://localhost:${config.port || 3001}`,
        description: 'Servidor local'
      }
    ],
    tags: [
      {
        name: 'Auth',
        description: 'Rotas de autenticacao com Cognito'
      },
      {
        name: 'System',
        description: 'Rotas operacionais'
      }
    ],
    paths: {
      '/health': {
        get: {
          tags: ['System'],
          summary: 'Verifica se a API esta online',
          responses: {
            200: {
              description: 'API online',
              content: {
                'application/json': {
                  schema: ref('HealthResponse')
                }
              }
            }
          }
        }
      },
      '/auth/config': {
        get: {
          tags: ['Auth'],
          summary: 'Retorna configuracao publica do Cognito para o frontend',
          responses: {
            200: jsonResponse('Configuracao publica do Cognito', 'AuthConfigResponse')
          }
        }
      },
      '/auth/hosted-ui-urls': {
        get: {
          tags: ['Auth'],
          summary: 'Retorna URLs do Hosted UI para login social e logout',
          responses: {
            200: jsonResponse('URLs do Cognito Hosted UI', 'HostedUiUrlsResponse'),
            400: jsonResponse('Configuracao ausente', 'ErrorResponse')
          }
        }
      },
      '/auth/signup': {
        post: {
          tags: ['Auth'],
          summary: 'Cadastra um usuario no Cognito',
          requestBody: jsonRequest('SignUpRequest'),
          responses: {
            201: jsonResponse('Usuario cadastrado aguardando confirmacao', 'SignUpResponse'),
            400: jsonResponse('Payload invalido ou usuario ja cadastrado', 'ErrorResponse')
          }
        }
      },
      '/auth/confirm-signup': {
        post: {
          tags: ['Auth'],
          summary: 'Confirma cadastro usando codigo recebido por email/SMS',
          requestBody: jsonRequest('ConfirmSignUpRequest'),
          responses: {
            200: jsonResponse('Cadastro confirmado', 'ConfirmSignUpResponse'),
            400: jsonResponse('Codigo invalido ou expirado', 'ErrorResponse')
          }
        }
      },
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Autentica usuario por email e senha',
          requestBody: jsonRequest('LoginRequest'),
          responses: {
            200: jsonResponse('Login concluido com tokens', 'AuthTokensResponse'),
            202: jsonResponse('MFA requerido', 'MfaChallengeResponse'),
            400: jsonResponse('Payload invalido', 'ErrorResponse'),
            401: jsonResponse('Credenciais invalidas', 'ErrorResponse')
          }
        }
      },
      '/auth/respond-to-mfa': {
        post: {
          tags: ['Auth'],
          summary: 'Responde ao desafio MFA retornado pelo Cognito',
          requestBody: jsonRequest('RespondToMfaRequest'),
          responses: {
            200: jsonResponse('MFA validado e tokens emitidos', 'AuthTokensResponse'),
            400: jsonResponse('Codigo invalido ou payload invalido', 'ErrorResponse')
          }
        }
      },
      '/auth/forgot-password': {
        post: {
          tags: ['Auth'],
          summary: 'Solicita codigo para redefinir senha',
          requestBody: jsonRequest('ForgotPasswordRequest'),
          responses: {
            200: jsonResponse('Codigo enviado', 'ForgotPasswordResponse'),
            400: jsonResponse('Payload invalido', 'ErrorResponse')
          }
        }
      },
      '/auth/confirm-forgot-password': {
        post: {
          tags: ['Auth'],
          summary: 'Confirma nova senha usando codigo recebido',
          requestBody: jsonRequest('ConfirmForgotPasswordRequest'),
          responses: {
            200: jsonResponse('Senha alterada', 'ConfirmForgotPasswordResponse'),
            400: jsonResponse('Codigo invalido, expirado ou senha fora da politica', 'ErrorResponse')
          }
        }
      },
      '/auth/logout': {
        post: {
          tags: ['Auth'],
          summary: 'Encerra sessao no Cognito',
          requestBody: jsonRequest('LogoutRequest'),
          responses: {
            200: jsonResponse('Logout realizado', 'LogoutResponse'),
            400: jsonResponse('Token ausente ou invalido', 'ErrorResponse')
          }
        }
      }
    },
    components: {
      schemas: {
        HealthResponse: objectSchema({
          status: stringSchema('ok')
        }),
        AuthConfigResponse: objectSchema({
          region: stringSchema(config.awsRegion || 'us-east-2'),
          userPoolId: stringSchema(config.cognitoUserPoolId || 'us-east-2_example'),
          clientId: stringSchema(config.cognitoClientId || 'client-id'),
          domain: stringSchema(config.cognitoDomain || 'https://example.auth.us-east-2.amazoncognito.com'),
          redirectSignIn: stringSchema(config.cognitoRedirectSignIn || 'http://localhost:3000/auth/callback'),
          redirectSignOut: stringSchema(config.cognitoRedirectSignOut || 'http://localhost:3000/'),
          scopes: {
            type: 'array',
            items: { type: 'string' },
            example: config.cognitoScopes || ['openid', 'email', 'profile']
          }
        }),
        HostedUiUrlsResponse: objectSchema({
          authorizationUrl: stringSchema('https://example.auth.us-east-2.amazoncognito.com/oauth2/authorize?...'),
          logoutUrl: stringSchema('https://example.auth.us-east-2.amazoncognito.com/logout?...')
        }),
        SignUpRequest: objectSchema({
          email: stringSchema('aluno@example.com'),
          password: stringSchema('SenhaForte123!'),
          name: stringSchema('Aluno')
        }, ['email', 'password']),
        SignUpResponse: objectSchema({
          userSub: stringSchema('d1cbe5a0-a0a1-70f2-ed7a-4142b909217b'),
          confirmed: { type: 'boolean', example: false },
          delivery: { type: 'object', additionalProperties: true }
        }),
        ConfirmSignUpRequest: objectSchema({
          email: stringSchema('aluno@example.com'),
          code: stringSchema('123456')
        }, ['email', 'code']),
        ConfirmSignUpResponse: objectSchema({
          confirmed: { type: 'boolean', example: true }
        }),
        LoginRequest: objectSchema({
          email: stringSchema('aluno@example.com'),
          password: stringSchema('SenhaForte123!')
        }, ['email', 'password']),
        AuthTokensResponse: objectSchema({
          accessToken: stringSchema('eyJ...'),
          idToken: stringSchema('eyJ...'),
          refreshToken: stringSchema('eyJ...'),
          expiresIn: { type: 'integer', example: 3600 },
          tokenType: stringSchema('Bearer')
        }),
        MfaChallengeResponse: objectSchema({
          challengeName: stringSchema('SOFTWARE_TOKEN_MFA'),
          session: stringSchema('mfa-session'),
          parameters: { type: 'object', additionalProperties: true }
        }),
        RespondToMfaRequest: objectSchema({
          email: stringSchema('aluno@example.com'),
          code: stringSchema('123456'),
          session: stringSchema('mfa-session'),
          challengeName: stringSchema('SOFTWARE_TOKEN_MFA')
        }, ['email', 'code', 'session', 'challengeName']),
        ForgotPasswordRequest: objectSchema({
          email: stringSchema('aluno@example.com')
        }, ['email']),
        ForgotPasswordResponse: objectSchema({
          delivery: { type: 'object', additionalProperties: true }
        }),
        ConfirmForgotPasswordRequest: objectSchema({
          email: stringSchema('aluno@example.com'),
          code: stringSchema('123456'),
          newPassword: stringSchema('NovaSenhaForte123!')
        }, ['email', 'code', 'newPassword']),
        ConfirmForgotPasswordResponse: objectSchema({
          passwordChanged: { type: 'boolean', example: true }
        }),
        LogoutRequest: objectSchema({
          accessToken: stringSchema('eyJ...'),
          refreshToken: stringSchema('eyJ...')
        }),
        LogoutResponse: objectSchema({
          loggedOut: { type: 'boolean', example: true }
        }),
        ErrorResponse: objectSchema({
          error: stringSchema('Mensagem de erro.')
        })
      }
    }
  };
}

export function createSwaggerHtml() {
  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <title>Auth API - Swagger</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css">
    <style>
      body { margin: 0; background: #f7f8fa; }
      .topbar { display: none; }
    </style>
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
    <script>
      window.ui = SwaggerUIBundle({
        url: '/openapi.json',
        dom_id: '#swagger-ui',
        deepLinking: true,
        persistAuthorization: true
      });
    </script>
  </body>
</html>`;
}

function jsonRequest(schemaName) {
  return {
    required: true,
    content: {
      'application/json': {
        schema: ref(schemaName)
      }
    }
  };
}

function jsonResponse(description, schemaName) {
  return {
    description,
    content: {
      'application/json': {
        schema: ref(schemaName)
      }
    }
  };
}

function ref(schemaName) {
  return {
    $ref: `#/components/schemas/${schemaName}`
  };
}

function objectSchema(properties, required = []) {
  return {
    type: 'object',
    required,
    properties
  };
}

function stringSchema(example) {
  return {
    type: 'string',
    example
  };
}
