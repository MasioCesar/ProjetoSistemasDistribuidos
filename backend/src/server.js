import { createApp } from './app.js';
import { env, validateConfig } from './config/env.js';
import { createCognitoAuthService } from './services/cognitoAuthService.js';

const problems = validateConfig(env);

if (problems.length > 0) {
  console.warn('\n[AVISO] Configuracao do Cognito incompleta — algumas rotas vao falhar:');
  for (const problem of problems) {
    console.warn(`  - ${problem}`);
  }
  console.warn('Preencha o arquivo .env (veja .env.example) antes de testar a integracao.\n');
}

const authService = createCognitoAuthService({ config: env });
const app = createApp({ authService, config: env });

app.listen(env.port, () => {
  console.log(`Backend rodando em http://localhost:${env.port}`);
});
