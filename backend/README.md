# Backend - Autenticacao com Amazon Cognito

API HTTP para integrar o frontend com Amazon Cognito.

## Como rodar

```bash
cd backend
npm install
cp .env.example .env
npm start
```

## Como testar as rotas

```bash
cd backend
npm test
```

Os testes usam mocks e nao chamam a AWS.

## Swagger

Com o backend rodando, acesse:

```text
http://localhost:3001/docs
```

O contrato OpenAPI fica em:

```text
http://localhost:3001/openapi.json
```

## Rotas

- `GET /health`: verifica se a API esta no ar.
- `GET /auth/config`: retorna configuracao publica para o frontend.
- `GET /auth/hosted-ui-urls`: retorna URLs do Hosted UI para login social e logout.
- `POST /auth/signup`: cadastra usuario no Cognito.
- `POST /auth/confirm-signup`: confirma cadastro com codigo enviado por email/SMS.
- `POST /auth/resend-code`: reenvia o codigo de confirmacao de cadastro.
- `POST /auth/login`: autentica usuario.
- `POST /auth/respond-to-mfa`: responde desafio MFA.
- `POST /auth/forgot-password`: solicita redefinicao de senha.
- `POST /auth/confirm-forgot-password`: confirma nova senha.
- `POST /auth/logout`: invalida refresh token.

## Exemplo de payloads

### Cadastro

```json
{
  "email": "aluno@example.com",
  "password": "SenhaForte123!",
  "name": "Aluno"
}
```

### Login

```json
{
  "email": "aluno@example.com",
  "password": "SenhaForte123!"
}
```

## Configuracao Cognito sugerida para a entrega

Mais detalhes em `docs/cognito.md`.
Autorizacao por grupos em `docs/autorizacao-grupos-cognito.md`.

- User Pool com login por email.
- Politica de senha com minimo de 8 caracteres, maiuscula, minuscula, numero e simbolo.
- App Client sem client secret para SPA/mobile ou com secret para backend confidencial.
- Authentication flow `USER_PASSWORD_AUTH` habilitado no App Client para login por API.
- MFA opcional ou obrigatorio com TOTP/SMS conforme requisito do professor.
- Hosted UI com dominio Cognito configurado.
- Identity providers Google/Facebook vinculados ao App Client.
- Callback URLs apontando para o frontend.
- Logout URLs apontando para a tela inicial do frontend.

## Variaveis de ambiente

Veja `.env.example`.
