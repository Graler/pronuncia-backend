import { Router } from 'express';
import { GetPronunciationController } from '../controllers/get-pronunciation-controller';
import { asyncHandler } from '../middlewares/async-handler';

export interface PronunciationRoutesDependencies {
  getPronunciationController: GetPronunciationController;
}

export function createPronunciationRoutes(deps: PronunciationRoutesDependencies): Router {
  const router = Router();
  router.get('/pronunciations', asyncHandler(deps.getPronunciationController.handle));
  return router;
}
