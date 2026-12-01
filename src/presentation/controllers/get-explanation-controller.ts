import { Request, Response } from 'express';
import { ExplainTextUseCase } from '../../application/use-cases/explain-text';
import { getExplanationQuerySchema } from '../http/get-explanation-schema';
import { presentExplanation } from '../http/presenters/explanation-presenter';

export class GetExplanationController {
  constructor(private readonly explainText: ExplainTextUseCase) {}

  handle = async (req: Request, res: Response): Promise<void> => {
    const { text } = getExplanationQuerySchema.parse(req.query);
    const explanation = await this.explainText.execute({ text });
    res.status(200).json(presentExplanation(explanation));
  };
}
