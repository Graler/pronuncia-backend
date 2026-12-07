import { Router } from 'express';
import { PostSpeechCheckController } from '../controllers/post-speech-check-controller';
import { PostSpeechTipsController } from '../controllers/post-speech-tips-controller';
import { asyncHandler } from '../middlewares/async-handler';

export interface SpeechRoutesDependencies {
  postSpeechCheckController: PostSpeechCheckController;
  postSpeechTipsController: PostSpeechTipsController;
}

export function createSpeechRoutes(deps: SpeechRoutesDependencies): Router {
  const router = Router();
  router.post('/speech-checks', asyncHandler(deps.postSpeechCheckController.handle));
  router.post('/speech-tips', asyncHandler(deps.postSpeechTipsController.handle));
  return router;
}
