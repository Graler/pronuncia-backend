import { PhoneticTranscription } from '../../domain/value-objects/phonetic-transcription';
import { Word } from '../../domain/value-objects/word';

export interface PhoneticDictionary {
  /** Devolve null quando a palavra não está no dicionário. */
  lookup(word: Word): Promise<PhoneticTranscription | null>;
}
