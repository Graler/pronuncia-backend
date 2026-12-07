import { ArpabetSymbol, Consonant, Phoneme, Vowel } from '../value-objects/phoneme';
import { Respelling } from '../value-objects/respelling';
import { SPECIAL_SOUNDS, SpecialSound, SpecialSoundSymbol } from '../value-objects/special-sound';
import { Syllable } from '../value-objects/syllable';

/** Grafia da vogal com tônica primária e nas demais posições. */
const VOWEL_SPELLING: Record<Vowel, { primary: string; other: string }> = {
  AA: { primary: 'á', other: 'á' },
  AE: { primary: 'é', other: 'é' },
  AH: { primary: 'â', other: 'â' },
  AO: { primary: 'ó', other: 'ó' },
  AW: { primary: 'áu', other: 'áu' },
  AY: { primary: 'ái', other: 'ái' },
  EH: { primary: 'é', other: 'é' },
  ER: { primary: 'êr', other: 'er' },
  EY: { primary: 'êi', other: 'êi' },
  IH: { primary: 'í', other: 'i' },
  IY: { primary: 'í', other: 'i' },
  OW: { primary: 'ôu', other: 'ôu' },
  OY: { primary: 'ói', other: 'ói' },
  UH: { primary: 'ú', other: 'u' },
  UW: { primary: 'ú', other: 'u' },
};

const CONSONANT_SPELLING: Partial<Record<Consonant, string>> = {
  CH: 'tch', JH: 'dj', SH: 'ch', ZH: 'j', NG: 'ng', W: 'u', Y: 'i', HH: 'h', TH: 'th', DH: 'dh',
};

export const SPECIAL_SOUND_OF: Partial<Record<ArpabetSymbol, SpecialSoundSymbol>> = {
  TH: 'th', DH: 'dh', HH: 'h', R: 'r', ER: 'r',
};

// Antes destas vogais o "g" do português viraria "j"; "gu" mantém o som de "g".
const SOFTENING_VOWELS: ReadonlySet<ArpabetSymbol> = new Set(['AE', 'EH', 'ER', 'EY', 'IH', 'IY']);

/**
 * Flap americano: t/d entre vogal (ou r) e vogal átona soa como o "r" de "caro".
 * Exceção: antes de "n" silábico (didn't, button, important) o americano usa parada glotal, não flap.
 */
function isFlap(word: readonly Phoneme[], index: number): boolean {
  const [previous, phoneme, next] = [word[index - 1], word[index], word[index + 1]];
  if (phoneme.symbol !== 'T' && phoneme.symbol !== 'D') return false;
  const afterVowelOrR = previous !== undefined && (previous.isVowel || previous.symbol === 'R');
  if (!afterVowelOrR || next === undefined || !next.isVowel || next.stress !== 0) return false;
  return !isSyllabicN(word, index + 1);
}

/** "ən" átono sem vogal depois: é o "n" silábico de button (ˈbʌʔn̩). */
function isSyllabicN(word: readonly Phoneme[], vowelIndex: number): boolean {
  const vowel = word[vowelIndex];
  const afterVowel = word[vowelIndex + 1];
  const afterN = word[vowelIndex + 2];
  return vowel.symbol === 'AH' && afterVowel?.symbol === 'N' && (afterN === undefined || !afterN.isVowel);
}

function spellConsonant(word: readonly Phoneme[], index: number): string {
  const phoneme = word[index];
  const next = word[index + 1];
  if (isFlap(word, index)) return 'r';
  if (phoneme.symbol === 'NG' && (next?.symbol === 'K' || next?.symbol === 'G')) return 'n';
  if (phoneme.symbol === 'G' && next !== undefined && SOFTENING_VOWELS.has(next.symbol)) return 'gu';
  return CONSONANT_SPELLING[phoneme.symbol as Consonant] ?? phoneme.symbol.toLowerCase();
}

function spell(word: readonly Phoneme[], index: number): string {
  const phoneme = word[index];
  if (phoneme.isVowel) {
    const spelling = VOWEL_SPELLING[phoneme.symbol as Vowel];
    return phoneme.stress === 1 ? spelling.primary : spelling.other;
  }
  return spellConsonant(word, index);
}

/** Escreve a pronúncia americana com letras do português, sílaba tônica em maiúsculas. */
export function respell(syllables: Syllable[]): Respelling {
  const word = syllables.flatMap(syllable => syllable.phonemes);
  let position = 0;

  const respelled = syllables.map(syllable => {
    const text = syllable.phonemes
      .map(() => spell(word, position++))
      .join('');
    const stressed = syllable.stress === 1;
    return { text: stressed ? text.toUpperCase() : text, stressed };
  });

  const specialSounds: SpecialSound[] = [];
  for (const phoneme of word) {
    const symbol = SPECIAL_SOUND_OF[phoneme.symbol];
    if (symbol && !specialSounds.some(sound => sound.symbol === symbol)) specialSounds.push(SPECIAL_SOUNDS[symbol]);
  }

  return { text: respelled.map(syllable => syllable.text).join('-'), syllables: respelled, specialSounds };
}
