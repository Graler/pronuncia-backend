import { describe, expect, it } from 'vitest';
import { diffPhonemes, wrongSyllables } from '../../src/domain/services/phoneme-diff';
import { syllabify } from '../../src/domain/services/syllabifier';
import { PhoneticTranscription } from '../../src/domain/value-objects/phonetic-transcription';

const phonemes = (arpabet: string) => PhoneticTranscription.parse(arpabet).phonemes;

describe('diffPhonemes', () => {
  it('think x sink: o TH foi trocado', () => {
    const diff = diffPhonemes(phonemes('TH IH1 NG K'), phonemes('S IH1 NG K'));
    expect([...diff.wrong]).toEqual([0]);
    expect(diff.inserted).toEqual([]);
    expect(diff.identical).toBe(false);
  });

  it('water x walker: o T do meio foi trocado', () => {
    expect([...diffPhonemes(phonemes('W AO1 T ER0'), phonemes('W AO1 K ER0')).wrong]).toEqual([2]);
  });

  it('fonema omitido conta como errado', () => {
    const diff = diffPhonemes(phonemes('S T AA1 R'), phonemes('S AA1 R'));
    expect([...diff.wrong]).toEqual([1]);
  });

  it('fonema a mais é registrado antes da posição esperada', () => {
    const diff = diffPhonemes(phonemes('S AA1 R'), phonemes('S T AA1 R'));
    expect([...diff.wrong]).toEqual([]);
    expect(diff.inserted).toEqual([1]);
    expect(diff.identical).toBe(false);
  });

  it('their x there: mesmos fonemas são idênticos', () => {
    expect(diffPhonemes(phonemes('DH EH1 R'), phonemes('DH EH1 R')).identical).toBe(true);
  });

  it('a tônica não conta como diferença de fonema', () => {
    expect(diffPhonemes(phonemes('AH0 B AW1 T'), phonemes('AH1 B AW0 T')).identical).toBe(true);
  });
});

describe('wrongSyllables', () => {
  const computer = syllabify(PhoneticTranscription.parse('K AH0 M P Y UW1 T ER0')); // K AH M | P Y UW | T ER

  it('marca só a sílaba onde o fonema errado está', () => {
    const diff = diffPhonemes(phonemes('K AH0 M P Y UW1 T ER0'), phonemes('K AH0 M P Y UW1 D ER0'));
    expect(wrongSyllables(computer, diff)).toEqual([false, false, true]);
  });

  it('fonema a mais vai para a sílaba que o recebe, e no fim da palavra, para a última', () => {
    const middle = diffPhonemes(phonemes('K AH0 M P Y UW1 T ER0'), phonemes('K AH0 M B P Y UW1 T ER0'));
    expect(wrongSyllables(computer, middle)).toEqual([false, true, false]);
    const end = diffPhonemes(phonemes('K AH0 M P Y UW1 T ER0'), phonemes('K AH0 M P Y UW1 T ER0 Z'));
    expect(wrongSyllables(computer, end)).toEqual([false, false, true]);
  });
});
