import { Request, Response } from 'express';
import { GetPronunciationUseCase } from '../../application/use-cases/get-pronunciation';
import { getPronunciationQuerySchema } from '../http/get-pronunciation-schema';
import { presentPronunciation } from '../http/presenters/pronunciation-presenter';

export class GetPronunciationController {
  constructor(private readonly getPronunciation: GetPronunciationUseCase) {}

  handle = async (req: Request, res: Response): Promise<void> => {
    const { text } = getPronunciationQuerySchema.parse(req.query);
    const output = await this.getPronunciation.execute({ text });
    res.status(200).json(presentPronunciation(output));
  };
}
