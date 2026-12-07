import cors from 'cors';
import express, { Express } from 'express';
import { errorHandler } from '../presentation/middlewares/error-handler';
import { AiRoutesDependencies, createAiRoutes } from '../presentation/routes/ai-routes';
import { createPronunciationRoutes, PronunciationRoutesDependencies } from '../presentation/routes/pronunciation-routes';
import { createSpeechRoutes, SpeechRoutesDependencies } from '../presentation/routes/speech-routes';

export interface AppOptions {
  frontendOrigin: string;
}

export type AppDependencies = PronunciationRoutesDependencies & AiRoutesDependencies & SpeechRoutesDependencies;

export function createApp(deps: AppDependencies, options: AppOptions): Express {
  const app = express();
  app.disable('x-powered-by');
  // Em lista, o cors só devolve o header quando a origem da requisição é a do frontend.
  app.use(cors({ origin: [options.frontendOrigin], methods: ['GET', 'POST'] }));
  // O histórico do chat vai no corpo: 20 mensagens, com respostas de até 8000 caracteres.
  app.use(express.json({ limit: '256kb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use(createPronunciationRoutes(deps));
  app.use(createAiRoutes(deps));
  app.use(createSpeechRoutes(deps));

  app.use((_req, res) => {
    res.status(404).json({ error: { code: 'not_found', message: 'Rota não encontrada.' } });
  });
  app.use(errorHandler);

  return app;
}
