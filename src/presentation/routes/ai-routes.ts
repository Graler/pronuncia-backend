import { Router } from 'express';
import { GetExplanationController } from '../controllers/get-explanation-controller';
import { PostTutorMessageController } from '../controllers/post-tutor-message-controller';
import { asyncHandler } from '../middlewares/async-handler';

export interface AiRoutesDependencies {
  getExplanationController: GetExplanationController;
  postTutorMessageController: PostTutorMessageController;
}

export function createAiRoutes(deps: AiRoutesDependencies): Router {
  const router = Router();
  router.get('/explanations', asyncHandler(deps.getExplanationController.handle));
  router.post('/tutor/messages', asyncHandler(deps.postTutorMessageController.handle));
  return router;
}
