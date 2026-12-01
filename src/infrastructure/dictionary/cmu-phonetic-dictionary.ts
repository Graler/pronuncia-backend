import { readFileSync } from 'node:fs';
import { PhoneticDictionary } from '../../application/ports/phonetic-dictionary';
import { PhoneticTranscription } from '../../domain/value-objects/phonetic-transcription';
import { Word } from '../../domain/value-objects/word';

// Variantes de pronúncia vêm como "where(2)"; a v1 usa só a primeira.
const VARIANT_SUFFIX = /\(\d+\)$/;

/** CMU Pronouncing Dictionary (inglês americano) carregado em memória. */
export class CmuPhoneticDictionary implements PhoneticDictionary {
  private constructor(private readonly entries: ReadonlyMap<string, string>) {}

  static fromFile(path: string): CmuPhoneticDictionary {
    return CmuPhoneticDictionary.fromText(readFileSync(path, 'utf8'));
  }

  static fromText(text: string): CmuPhoneticDictionary {
    const entries = new Map<string, string>();
    for (const line of text.split('\n')) {
      const content = line.split('#')[0].trim();
      const separator = content.indexOf(' ');
      if (separator === -1) continue;
      const key = content.slice(0, separator);
      if (VARIANT_SUFFIX.test(key) || entries.has(key)) continue;
      // O parse fica para a busca: transformar as 135 mil linhas no boot seria desperdício.
      entries.set(key, content.slice(separator + 1).trim());
    }
    return new CmuPhoneticDictionary(entries);
  }

  async lookup(word: Word): Promise<PhoneticTranscription | null> {
    const arpabet = this.entries.get(word.value);
    if (arpabet === undefined) return null;
    try {
      return PhoneticTranscription.parse(arpabet);
    } catch {
      // Poucas entradas não têm vogal (hmm, mm, fs) e não formam sílabas: tratadas como ausentes.
      return null;
    }
  }
}
