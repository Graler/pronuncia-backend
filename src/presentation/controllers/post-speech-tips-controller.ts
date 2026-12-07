import { Request, Response } from 'express';
import { CoachSpeechUseCase } from '../../application/use-cases/coach-speech';
import { presentSpeechTips } from '../http/presenters/speech-presenter';
import { postSpeechTipsSchema } from '../http/speech-schema';

export class PostSpeechTipsController {
  constructor(private readonly coachSpeech: CoachSpeechUseCase) {}

  handle = async (req: Request, res: Response): Promise<void> => {
    const input = postSpeechTipsSchema.parse(req.body);
    res.status(200).json(presentSpeechTips(await this.coachSpeech.execute(input)));
  };
}
