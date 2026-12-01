import { Request, Response } from 'express';
import { AskTutorUseCase } from '../../application/use-cases/ask-tutor';
import { postTutorMessageSchema } from '../http/post-tutor-message-schema';

export class PostTutorMessageController {
  constructor(private readonly askTutor: AskTutorUseCase) {}

  handle = async (req: Request, res: Response): Promise<void> => {
    const input = postTutorMessageSchema.parse(req.body);
    const { reply } = await this.askTutor.execute(input);
    res.status(200).json({ reply });
  };
}
