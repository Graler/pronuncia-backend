import { describe, expect, it } from 'vitest';
import { PhoneticTranscription } from '../../src/domain/value-objects/phonetic-transcription';

describe('PhoneticTranscription', () => {
  it('lê fonemas com tônica', () => {
    const t = PhoneticTranscription.parse('W AO1 T ER0');
    expect(t.phonemes.map(p => [p.symbol, p.stress, p.isVowel])).toEqual([
      ['W', null, false],
      ['AO', 1, true],
      ['T', null, false],
      ['ER', 0, true],
    ]);
  });

  it('aceita tônica secundária', () => {
    expect(PhoneticTranscription.parse('L AO2').phonemes[1].stress).toBe(2);
  });

  it.each(['', 'XX1', 'EH', 'R1', 'T K'])('recusa transcrição inválida %j', raw => {
    expect(() => PhoneticTranscription.parse(raw)).toThrow();
  });
});
