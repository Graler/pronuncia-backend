import { Request, Response } from 'express';
import { CheckSpeechUseCase } from '../../application/use-cases/check-speech';
import { presentSpeechCheck } from '../http/presenters/speech-presenter';
import { postSpeechCheckSchema } from '../http/speech-schema';

export class PostSpeechCheckController {
  constructor(private readonly checkSpeech: CheckSpeechUseCase) {}

  handle = async (req: Request, res: Response): Promise<void> => {
    const input = postSpeechCheckSchema.parse(req.body);
    res.status(200).json(presentSpeechCheck(await this.checkSpeech.execute(input)));
  };
}
