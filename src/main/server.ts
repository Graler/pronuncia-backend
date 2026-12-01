import { loadEnv } from '../shared/config/env';
import { createApp } from './app';
import { buildContainer, describeAi } from './container';

const env = loadEnv();
const app = createApp(buildContainer(env), { frontendOrigin: env.FRONTEND_ORIGIN });

const server = app.listen(env.PORT, env.HOST, () => {
  console.log(`API de pronúncia ouvindo em ${env.HOST}:${env.PORT}`);
  console.log(describeAi(env));
});

function shutdown(signal: string): void {
  console.log(`${signal} recebido, encerrando...`);
  server.close(() => process.exit(0));
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
