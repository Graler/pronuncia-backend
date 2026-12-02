import { Word } from '../../domain/value-objects/word';

export interface SpellingSuggester {
  /** Palavras parecidas com a digitada, mais prováveis primeiro (até 5). Nunca lança: falha vira lista vazia. */
  suggest(word: Word): Promise<string[]>;
}
