export const VOWELS = ['AA', 'AE', 'AH', 'AO', 'AW', 'AY', 'EH', 'ER', 'EY', 'IH', 'IY', 'OW', 'OY', 'UH', 'UW'] as const;
export const CONSONANTS = [
  'B', 'CH', 'D', 'DH', 'F', 'G', 'HH', 'JH', 'K', 'L', 'M', 'N', 'NG',
  'P', 'R', 'S', 'SH', 'T', 'TH', 'V', 'W', 'Y', 'Z', 'ZH',
] as const;

export type Vowel = (typeof VOWELS)[number];
export type Consonant = (typeof CONSONANTS)[number];
export type ArpabetSymbol = Vowel | Consonant;
export type Stress = 0 | 1 | 2;

const VOWEL_SET: ReadonlySet<string> = new Set(VOWELS);
const CONSONANT_SET: ReadonlySet<string> = new Set(CONSONANTS);
const TOKEN = /^([A-Z]+)([012])?$/;

/** Um fonema ARPAbet; vogais carregam a tônica (0 átona, 1 primária, 2 secundária). */
export class Phoneme {
  private constructor(
    readonly symbol: ArpabetSymbol,
    readonly stress: Stress | null,
  ) {}

  static parse(token: string): Phoneme {
    const match = TOKEN.exec(token);
    if (!match) throw new Error(`Fonema inválido: "${token}"`);
    const [, symbol, stress] = match;

    if (VOWEL_SET.has(symbol)) {
      if (stress === undefined) throw new Error(`Vogal sem tônica: "${token}"`);
      return new Phoneme(symbol as Vowel, Number(stress) as Stress);
    }
    if (CONSONANT_SET.has(symbol)) {
      if (stress !== undefined) throw new Error(`Consoante com tônica: "${token}"`);
      return new Phoneme(symbol as Consonant, null);
    }
    throw new Error(`Fonema desconhecido: "${token}"`);
  }

  get isVowel(): boolean {
    return this.stress !== null;
  }
}
