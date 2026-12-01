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
  translation: string | null;
  audioUrl: string | null;
}
