# Autorizacao por grupos com Amazon Cognito

Este projeto agora valida autorizacao no backend.

Antes, o frontend lia `cognito:groups` do token e decidia se o usuario era `Admin` ou `Trader`. Isso servia apenas para alterar a interface. Agora o backend tambem valida o JWT do Cognito e bloqueia rotas restritas.

## O que foi implementado no backend

- Leitura do header `Authorization: Bearer <accessToken>`.
- Validacao da assinatura JWT usando o JWKS publico do User Pool.
- Validacao de `issuer`, expiracao e `client_id`/`aud`.
- Leitura da claim `cognito:groups`.
- Bloqueio de rotas por grupo.

## Rotas protegidas

### Usuario autenticado

```http
GET /auth/me
Authorization: Bearer <accessToken>
```

Retorna o usuario validado pelo backend:

```json
{
  "user": {
    "sub": "...",
    "email": "admin@example.com",
    "name": "Admin",
    "groups": ["Admin"],
    "role": "Admin",
    "tokenUse": "access"
  }
}
```

### Rotas apenas para Admin

```http
GET /admin/security-summary
Authorization: Bearer <accessToken>
```

```http
GET /admin/security-logs
Authorization: Bearer <accessToken>
```

Se o usuario nao estiver no grupo `Admin`, o backend responde:

```http
403 Forbidden
```

## Como criar grupos no Cognito

1. Acesse o Console AWS.
2. Entre em `Amazon Cognito`.
3. Abra o User Pool do projeto.
4. No menu lateral, va em `Gerenciamento de usuarios`.
5. Clique em `Grupos`.
6. Clique em `Criar grupo`.
7. Crie um grupo chamado exatamente:

```text
Admin
```

8. Opcionalmente crie outro grupo:

```text
Trader
```

O nome importa. O frontend e o backend procuram `Admin` com A maiusculo.

## Como colocar usuario no grupo Admin

1. Dentro do mesmo User Pool, va em `Usuarios`.
2. Clique no usuario desejado.
3. Procure a aba ou secao `Associacoes de grupo`.
4. Clique em `Adicionar usuario ao grupo`.
5. Selecione `Admin`.
6. Salve.

Importante: depois de mudar grupo, faca logout e login de novo. O Cognito so coloca `cognito:groups` nos novos tokens emitidos apos a alteracao.

## Como testar no Swagger

1. Rode o backend:

```bash
npm start
```

2. Abra:

```text
http://localhost:3001/docs
```

3. Faca login em `POST /auth/login`.
4. Copie o `accessToken` retornado.
5. Clique no botao `Authorize` do Swagger.
6. Cole:

```text
Bearer SEU_ACCESS_TOKEN
```

7. Teste:

```text
GET /auth/me
GET /admin/security-summary
GET /admin/security-logs
```

Resultado esperado:

- Usuario no grupo `Admin`: recebe `200`.
- Usuario fora do grupo `Admin`: recebe `403`.
- Sem token: recebe `401`.

## Como testar no PowerShell

Depois de fazer login, copie o `accessToken` e rode:

```powershell
$token = "COLE_O_ACCESS_TOKEN_AQUI"

Invoke-RestMethod `
  -Method Get `
  -Uri http://localhost:3001/auth/me `
  -Headers @{ Authorization = "Bearer $token" }
```

Para testar rota admin:

```powershell
Invoke-RestMethod `
  -Method Get `
  -Uri http://localhost:3001/admin/security-logs `
  -Headers @{ Authorization = "Bearer $token" }
```

## Observacao importante

Os dados de `security-summary` e `security-logs` ainda sao mockados. O que e real agora e a autorizacao:

- token validado no backend;
- grupo lido do Cognito;
- rota admin bloqueada com `403` para usuarios sem grupo `Admin`.
