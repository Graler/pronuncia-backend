import { Phrase } from '../../domain/value-objects/phrase';
import { Explanation } from '../dto/explanation';
import { AiUnavailableError } from '../errors/ai-unavailable-error';
import { Explainer } from '../ports/explainer';

export class ExplainTextUseCase {
  constructor(private readonly explainer: Explainer) {}

  async execute(input: { text: string }): Promise<Explanation> {
    const phrase = Phrase.create(input.text);
    const explanation = await this.explainer.explain(phrase.text);
    if (!explanation) throw new AiUnavailableError();
    return explanation;
  }
}
