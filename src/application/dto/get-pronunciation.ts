import { RespelledSyllable } from '../../domain/value-objects/respelling';
import { SpecialSound } from '../../domain/value-objects/special-sound';

export interface GetPronunciationInput {
  text: string;
}

export type WordOutput =
  | { word: string; found: true; respelling: string; syllables: RespelledSyllable[]; ipa: string }
  | { word: string; found: false };

export interface GetPronunciationOutput {
  text: string;
  respelling: string;
  words: WordOutput[];
  specialSounds: SpecialSound[];
  /** O texto com as palavras escritas errado trocadas pelas certas, ou null quando não há o que sugerir. */
  suggestion: string | null;
  translation: string | null;
  audioUrl: string | null;
}
