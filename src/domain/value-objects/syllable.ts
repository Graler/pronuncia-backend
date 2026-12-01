import { Phoneme, Stress } from './phoneme';

export class Syllable {
  private readonly nucleus: Phoneme;

  constructor(readonly phonemes: readonly Phoneme[]) {
    const nucleus = phonemes.find(phoneme => phoneme.isVowel);
    if (!nucleus) throw new Error('Sílaba sem vogal.');
    this.nucleus = nucleus;
  }

  /** A tônica da sílaba é a da sua vogal. */
  get stress(): Stress {
    return this.nucleus.stress as Stress;
  }
}
