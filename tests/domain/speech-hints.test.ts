import { describe, expect, it } from 'vitest';
import { diffPhonemes } from '../../src/domain/services/phoneme-diff';
import { respell } from '../../src/domain/services/portuguese-respeller';
import { speechHints } from '../../src/domain/services/speech-hints';
import { syllabify } from '../../src/domain/services/syllabifier';
import { PhoneticTranscription } from '../../src/domain/value-objects/phonetic-transcription';

function hints(expected: string, heard: string): string[] {
  const expectedSyllables = syllabify(PhoneticTranscription.parse(expected));
  const heardSyllables = syllabify(PhoneticTranscription.parse(heard));
  const diff = diffPhonemes(expectedSyllables.flatMap(s => s.phonemes), heardSyllables.flatMap(s => s.phonemes));
  return speechHints({
    expected: expectedSyllables,
    expectedRespelling: respell(expectedSyllables).syllables,
    heard: heardSyllables,
    diff,
  });
}

describe('speechHints', () => {
  it('explica o som especial que foi trocado', () => {
    expect(hints('TH IH1 NG K', 'S IH1 NG K')).toEqual(['"th": língua entre os dentes, sopro sem voz']);
  });

  it('o ER errado aponta o r americano, uma vez só', () => {
    const [hint, ...rest] = hints('W AO1 T ER0', 'W AO1 T AH0');
    expect(hint).toMatch(/^"r": r americano/);
    expect(rest).toEqual([]);
  });

  it('avisa quando a sílaba forte caiu em outra posição', () => {
    // about (a-BOUT) falado com a força na primeira sílaba
    expect(hints('AH0 B AW1 T', 'AH1 B AW0 T')).toEqual(['A sílaba forte é a 2ª (BÁUT), não a 1ª.']);
  });

  it('troca comum de vogal não gera dica', () => {
    expect(hints('B IH1 T', 'B IY1 T')).toEqual([]);
  });
});
