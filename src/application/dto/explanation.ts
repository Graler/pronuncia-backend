export interface Meaning {
  partOfSpeech: string;
  meaning: string;
  example: string;
  exampleTranslation: string;
}

export interface Explanation {
  translation: string;
  /** Palavra por palavra; null quando não ajuda a entender. */
  literalTranslation: string | null;
  isExpression: boolean;
  meanings: Meaning[];
  usageNotes: string[];
  relatedExpressions: string[];
}
