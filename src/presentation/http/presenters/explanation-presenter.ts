import { Explanation } from '../../../application/dto/explanation';

export function presentExplanation(explanation: Explanation) {
  return {
    translation: explanation.translation,
    literalTranslation: explanation.literalTranslation,
    isExpression: explanation.isExpression,
    meanings: explanation.meanings.map(meaning => ({
      partOfSpeech: meaning.partOfSpeech,
      meaning: meaning.meaning,
      example: meaning.example,
      exampleTranslation: meaning.exampleTranslation,
    })),
    usageNotes: [...explanation.usageNotes],
    relatedExpressions: [...explanation.relatedExpressions],
    correction: explanation.correction,
  };
}
