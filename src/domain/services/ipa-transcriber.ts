import { ArpabetSymbol, Phoneme } from '../value-objects/phoneme';
import { Syllable } from '../value-objects/syllable';

const IPA: Record<Exclude<ArpabetSymbol, 'AH' | 'ER'>, string> = {
  AA: 'ɑ', AE: 'æ', AO: 'ɔ', AW: 'aʊ', AY: 'aɪ', EH: 'ɛ', EY: 'eɪ', IH: 'ɪ', IY: 'i',
  OW: 'oʊ', OY: 'ɔɪ', UH: 'ʊ', UW: 'u',
  B: 'b', CH: 'tʃ', D: 'd', DH: 'ð', F: 'f', G: 'ɡ', HH: 'h', JH: 'dʒ', K: 'k', L: 'l',
  M: 'm', N: 'n', NG: 'ŋ', P: 'p', R: 'r', S: 's', SH: 'ʃ', T: 't', TH: 'θ', V: 'v',
  W: 'w', Y: 'j', Z: 'z', ZH: 'ʒ',
};

function phonemeToIpa(phoneme: Phoneme): string {
  // AH e ER mudam de símbolo conforme a tônica: ʌ/ə e ɝ/ɚ.
  if (phoneme.symbol === 'AH') return phoneme.stress === 1 ? 'ʌ' : 'ə';
  if (phoneme.symbol === 'ER') return phoneme.stress === 1 ? 'ɝ' : 'ɚ';
  return IPA[phoneme.symbol];
}

const STRESS_MARK = { 0: '', 1: 'ˈ', 2: 'ˌ' } as const;

/** Transcrição IPA americana; marca a tônica só em palavras com mais de uma sílaba. */
export function toIpa(syllables: Syllable[]): string {
  const marked = syllables.length > 1;
  return syllables
    .map(syllable => (marked ? STRESS_MARK[syllable.stress] : '') + syllable.phonemes.map(phonemeToIpa).join(''))
    .join('');
}
