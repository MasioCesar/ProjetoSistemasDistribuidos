import { createApp } from './app.js';
import { env } from './config/env.js';
import { createCognitoAuthService } from './services/cognitoAuthService.js';

const authService = createCognitoAuthService({ config: env });
const app = createApp({ authService, config: env });

app.listen(env.port, () => {
  console.log(`Backend rodando em http://localhost:${env.port}`);
});
