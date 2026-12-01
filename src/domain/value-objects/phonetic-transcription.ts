import { Phoneme } from './phoneme';

/** Sequência de fonemas de uma palavra, no formato do CMU ("W AO1 T ER0"). */
export class PhoneticTranscription {
  private constructor(readonly phonemes: readonly Phoneme[]) {}

  static parse(arpabet: string): PhoneticTranscription {
    const tokens = arpabet.trim().split(/\s+/).filter(token => token !== '');
    const phonemes = tokens.map(token => Phoneme.parse(token));
    if (!phonemes.some(phoneme => phoneme.isVowel)) throw new Error(`Transcrição sem vogal: "${arpabet}"`);
    return new PhoneticTranscription(phonemes);
  }
}
