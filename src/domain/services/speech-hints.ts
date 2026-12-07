import { RespelledSyllable } from '../value-objects/respelling';
import { SPECIAL_SOUNDS } from '../value-objects/special-sound';
import { Syllable } from '../value-objects/syllable';
import { PhonemeDiff } from './phoneme-diff';
import { SPECIAL_SOUND_OF } from './portuguese-respeller';

export interface SpeechHintsInput {
  expected: readonly Syllable[];
  expectedRespelling: readonly RespelledSyllable[];
  heard: readonly Syllable[];
  diff: PhonemeDiff;
}

/** Dicas em pt-BR de como acertar a palavra, só com regras: sons que o português não tem e sílaba forte. */
export function speechHints({ expected, expectedRespelling, heard, diff }: SpeechHintsInput): string[] {
  const hints: string[] = [];
  const phonemes = expected.flatMap(syllable => syllable.phonemes);

  const symbols = new Set(
    [...diff.wrong].flatMap(index => {
      const symbol = SPECIAL_SOUND_OF[phonemes[index].symbol];
      return symbol ? [symbol] : [];
    }),
  );
  for (const symbol of symbols) hints.push(`"${symbol}": ${SPECIAL_SOUNDS[symbol].hint}`);

  const expectedStressed = expected.findIndex(syllable => syllable.stress === 1);
  const heardStressed = heard.findIndex(syllable => syllable.stress === 1);
  if (expected.length > 1 && expectedStressed >= 0 && heardStressed >= 0 && expectedStressed !== heardStressed) {
    const strong = expectedRespelling[expectedStressed].text.toUpperCase();
    hints.push(`A sílaba forte é a ${expectedStressed + 1}ª (${strong}), não a ${heardStressed + 1}ª.`);
  }
  return hints;
}
