import { describe, expect, it } from 'vitest';
import { syllabify } from '../../src/domain/services/syllabifier';
import { PhoneticTranscription } from '../../src/domain/value-objects/phonetic-transcription';

const show = (arpabet: string) =>
  syllabify(PhoneticTranscription.parse(arpabet)).map(s => s.phonemes.map(p => p.symbol).join(' '));

describe('syllabify', () => {
  it.each([
    ['W EH1 R', ['W EH R']],
    ['K AH0 M P Y UW1 T ER0', ['K AH M', 'P Y UW', 'T ER']], // computer
    ['HH AH0 L OW1', ['HH AH', 'L OW']], // hello
    ['B AE1 S K AH0 T', ['B AE S', 'K AH T']], // basket: grupo com s não abre sílaba interna
    ['EH1 K S T R AH0', ['EH K S', 'T R AH']], // extra
    ['TH IH1 NG K', ['TH IH NG K']], // think
    ['OW1 K EY1', ['OW', 'K EY']], // ok
    ['S IH1 NG ER0', ['S IH NG', 'ER']], // singer: ng nunca abre sílaba
  ])('%s', (arpabet, expected) => {
    expect(show(arpabet)).toEqual(expected);
  });

  it('a tônica da sílaba é a do seu núcleo', () => {
    const syllables = syllabify(PhoneticTranscription.parse('K AH0 M P Y UW1 T ER0'));
    expect(syllables.map(s => s.stress)).toEqual([0, 1, 0]);
  });
});
