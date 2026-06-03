# Runbook de testes - Fluxos de autenticacao

Roteiro para validar manualmente a integracao com o Cognito real.
Os comandos usam PowerShell (`Invoke-RestMethod`). Ajuste o e-mail e a senha.

Pre-requisitos:

- `backend/.env` preenchido (sem avisos ao subir `npm start`).
- Backend rodando em `http://localhost:3001`.
- Frontend rodando (`npm run dev`) na mesma porta das callback URLs do Cognito.

---

## Testes automatizados (mocks, nao chamam a AWS)

```bash
cd backend
npm test
```

Cobre: signup, resend-code, confirm-signup, login (com e sem MFA), respond-to-mfa,
forgot-password, logout, rotas protegidas por grupo e validacao de configuracao.

---

## 1. Sign-up + confirmacao (OK ja validado)

```powershell
$base = "http://localhost:3001"
Invoke-RestMethod "$base/auth/signup" -Method Post -ContentType "application/json" `
  -Body '{"email":"voce@example.com","password":"SenhaForte123!","name":"Voce"}'
```

Confirme no frontend (`/confirm-signup`) ou via API com o codigo do e-mail.
Se o codigo nao chegar, use o botao "Reenviar codigo" ou:

```powershell
Invoke-RestMethod "$base/auth/resend-code" -Method Post -ContentType "application/json" `
  -Body '{"email":"voce@example.com"}'
```

---

## 2. MFA (TOTP) - a validar

Pre-condicao: no Cognito, MFA = Optional ou Required com TOTP habilitado.

### 2.0 Associar o TOTP (enrollment) - dentro do app

O Cognito so envia o desafio MFA para usuarios que ja associaram um autenticador.
Esse cadastro e feito na propria aplicacao:

1. Faca login normalmente e va em **Seguranca** (menu lateral) ou acesse `/mfa-setup`.
2. Escaneie o QR code com Google Authenticator/Authy (ou digite a chave manual).
3. Informe o codigo de 6 digitos e clique em **Ativar MFA**.

Por API (equivalente ao que a tela faz), usando o `accessToken` de um login:

```powershell
$assoc = Invoke-RestMethod "$base/auth/mfa/associate" -Method Post -ContentType "application/json" `
  -Body (@{ accessToken = $login.accessToken } | ConvertTo-Json)
$assoc.secretCode   # digite essa chave no app autenticador

Invoke-RestMethod "$base/auth/mfa/verify" -Method Post -ContentType "application/json" `
  -Body (@{ accessToken = $login.accessToken; code = "123456" } | ConvertTo-Json)
```

Apos ativar, faca **logout e login de novo**: agora o login deve retornar o 202.

1. Login - deve retornar **202** com `challengeName: SOFTWARE_TOKEN_MFA` e uma `session`:

```powershell
$login = Invoke-RestMethod "$base/auth/login" -Method Post -ContentType "application/json" `
  -Body '{"email":"voce@example.com","password":"SenhaForte123!"}'
$login   # veja challengeName e session
```

2. Responder o desafio com o codigo de 6 digitos do app:

```powershell
$body = @{
  email         = "voce@example.com"
  code          = "123456"            # codigo atual do autenticador
  session       = $login.session
  challengeName = $login.challengeName
} | ConvertTo-Json

Invoke-RestMethod "$base/auth/respond-to-mfa" -Method Post -ContentType "application/json" -Body $body
```

Esperado: 200 com `accessToken`, `idToken`, `refreshToken`.

**No frontend:** o `Login.jsx` ja troca para a tela de codigo automaticamente ao
receber 202. Teste digitando o codigo do autenticador.

Criterios de aceite:
- [ ] Login sem MFA configurado retorna tokens direto (200).
- [ ] Login com MFA retorna 202 e a tela de codigo aparece.
- [ ] Codigo correto conclui o login; codigo errado mostra erro e nao loga.

---

## 3. Login social Google - a validar

Pre-condicao: dominio Cognito + Google como Identity Provider + Google habilitado
no App Client + callback `http://localhost:3000/auth/callback`.

Fluxo (pelo navegador, nao por curl):

1. Abra o frontend em `/login` e clique em **Google**.
2. O app chama `GET /auth/hosted-ui-urls`, adiciona `identity_provider=Google`
   e redireciona para a Hosted UI -> tela de consentimento do Google.
3. Apos autorizar, o Google volta para o Cognito, que redireciona para
   `/auth/callback?code=...`.
4. `AuthCallback.jsx` chama `POST /auth/oauth/token`, troca o code por tokens
   e entra logado no `/dashboard`.

Criterios de aceite:
- [ ] Botao Google redireciona para a tela do Google (nao para a lista de provedores).
- [ ] Retorno em `/auth/callback` conclui o login sem erro.
- [ ] `/auth/me` retorna o usuario federado (email vindo do Google).
- [ ] Erros (ex.: `redirect_mismatch`) aparecem na tela de callback.

Erros comuns:
- `redirect_mismatch`: a callback URL no Cognito nao bate com a do navegador (porta!).
- `invalid_client`: App Client com secret, mas o backend nao envia o secret.

---

## 4. Logout

```powershell
Invoke-RestMethod "$base/auth/logout" -Method Post -ContentType "application/json" `
  -Body (@{ accessToken = "<access>"; refreshToken = "<refresh>" } | ConvertTo-Json)
```

Esperado: 200 `loggedOut: true`. Depois, `GET /auth/me` com o token antigo deve dar 401.

---

## 5. Recuperacao de senha

```powershell
Invoke-RestMethod "$base/auth/forgot-password" -Method Post -ContentType "application/json" `
  -Body '{"email":"voce@example.com"}'
```

Depois, com o codigo do e-mail:

```powershell
Invoke-RestMethod "$base/auth/confirm-forgot-password" -Method Post -ContentType "application/json" `
  -Body '{"email":"voce@example.com","code":"123456","newPassword":"OutraSenha123!"}'
```

No frontend: tela `/forgot-password` faz os dois passos.
