import { Explanation } from '../../src/application/dto/explanation';
import { Explainer } from '../../src/application/ports/explainer';

export const breakALeg: Explanation = {
  translation: 'boa sorte',
  literalTranslation: 'quebre uma perna',
  isExpression: true,
  meanings: [
    {
      partOfSpeech: 'expressão',
      meaning: 'desejar sorte antes de uma apresentação',
      example: 'Break a leg tonight!',
      exampleTranslation: 'Boa sorte hoje à noite!',
    },
  ],
  usageNotes: ['Informal.'],
  relatedExpressions: ['good luck'],
  correction: null,
};

export class FakeExplainer implements Explainer {
  readonly calls: string[] = [];

  constructor(public result: Explanation | null = breakALeg) {}

  async explain(text: string): Promise<Explanation | null> {
    this.calls.push(text);
    return this.result;
  }
}
