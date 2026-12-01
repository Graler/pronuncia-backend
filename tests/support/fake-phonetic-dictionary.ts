import { PhoneticDictionary } from '../../src/application/ports/phonetic-dictionary';
import { PhoneticTranscription } from '../../src/domain/value-objects/phonetic-transcription';
import { Word } from '../../src/domain/value-objects/word';

/** Dicionário em memória: palavra em minúsculas → fonemas ARPAbet. */
export class FakePhoneticDictionary implements PhoneticDictionary {
  failing = false;

  constructor(private readonly entries: Record<string, string>) {}

  async lookup(word: Word): Promise<PhoneticTranscription | null> {
    if (this.failing) throw new Error('dicionário quebrado');
    const arpabet = this.entries[word.value];
    return arpabet === undefined ? null : PhoneticTranscription.parse(arpabet);
  }
}
