# Amazon Cognito - Configuracao e papel no backend

## O que e o Cognito

Amazon Cognito e o servico da AWS usado para autenticar usuarios. Neste projeto, ele fica responsavel por cadastro, confirmacao de conta, login, MFA, recuperacao de senha, logout e login social.

## Componentes usados

### User Pool

Banco gerenciado de usuarios da aplicacao. Ele guarda usuarios, senhas, atributos como email/nome e regras de seguranca.

Configuracao recomendada:

- Login por email.
- Email obrigatorio e verificado.
- Politica de senha forte: minimo 8 caracteres, letra maiuscula, letra minuscula, numero e simbolo.
- Recuperacao de conta por email.
- MFA opcional ou obrigatorio, dependendo da exigencia da disciplina.

### App Client

Representa a aplicacao que acessa o User Pool.

Configuracao recomendada:

- Habilitar `ALLOW_USER_PASSWORD_AUTH` para login por API.
- Habilitar refresh token.
- Para frontend SPA/mobile, preferir App Client sem client secret.
- Se usar client secret, o segredo deve ficar somente no backend.

### Hosted UI e dominio

Hosted UI e a tela pronta do Cognito usada principalmente para login social com Google/Facebook.

Configuracao recomendada:

- Criar dominio do Cognito.
- Configurar callback URL do frontend, por exemplo `http://localhost:3000/auth/callback`.
- Configurar logout URL do frontend, por exemplo `http://localhost:3000/`.
- Habilitar scopes `openid`, `email` e `profile`.

### Provedores externos

Google e Facebook podem ser ligados ao User Pool como Identity Providers.

Passos gerais:

1. Criar credenciais OAuth no Google/Facebook.
2. Cadastrar Client ID e Client Secret no Cognito.
3. Mapear atributos, como email e name.
4. Habilitar o provedor no App Client.
5. Testar login pela Hosted UI.

## Como o backend usa o Cognito

- `POST /auth/signup`: chama cadastro de usuario.
- `POST /auth/confirm-signup`: confirma o codigo recebido pelo usuario.
- `POST /auth/login`: autentica email/senha e retorna tokens ou desafio MFA.
- `POST /auth/respond-to-mfa`: envia o codigo MFA para concluir o login.
- `POST /auth/forgot-password`: solicita codigo de recuperacao de senha.
- `POST /auth/confirm-forgot-password`: confirma a nova senha.
- `POST /auth/logout`: invalida token no Cognito.
- `GET /auth/config`: entrega configuracao publica para o frontend.
- `GET /auth/hosted-ui-urls`: entrega URLs para login social e logout via Hosted UI.

## Tokens retornados

- `idToken`: identifica o usuario autenticado.
- `accessToken`: autoriza chamadas protegidas.
- `refreshToken`: renova a sessao sem novo login.

O frontend deve guardar tokens com cuidado. Em producao, a estrategia mais segura costuma usar cookies `HttpOnly` definidos pelo backend, mas para trabalho academico a integracao pode comecar usando resposta JSON e depois evoluir.
