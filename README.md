# Projeto Sistemas Distribuidos

Estrutura separada entre frontend e backend.

## Pastas

- `frontend/`: reservado para a interface da aplicacao.
- `backend/`: API de autenticacao com Amazon Cognito.

## Backend

O backend expoe rotas HTTP para cadastro, login, confirmacao, MFA, logout e consulta de configuracao publica do Cognito. Os testes usam um servico Cognito em memoria para validar o contrato das rotas sem chamar a AWS.

Veja [backend/README.md](backend/README.md) para configurar e testar.
