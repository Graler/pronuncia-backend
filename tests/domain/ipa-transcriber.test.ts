import { describe, expect, it } from 'vitest';
import { toIpa } from '../../src/domain/services/ipa-transcriber';
import { syllabify } from '../../src/domain/services/syllabifier';
import { PhoneticTranscription } from '../../src/domain/value-objects/phonetic-transcription';

describe('toIpa', () => {
  it.each([
    ['where', 'W EH1 R', 'wɛr'],
    ['are', 'AA1 R', 'ɑr'],
    ['you', 'Y UW1', 'ju'],
    ['water', 'W AO1 T ER0', 'ˈwɔtɚ'],
    ['computer', 'K AH0 M P Y UW1 T ER0', 'kəmˈpjutɚ'],
    ['hello', 'HH AH0 L OW1', 'həˈloʊ'],
    ['church', 'CH ER1 CH', 'tʃɝtʃ'],
    ['ok', 'OW1 K EY1', 'ˈoʊˈkeɪ'],
    ['hotel', 'HH OW0 T EH1 L', 'hoʊˈtɛl'],
    ['mother-in-law', 'M AH1 DH ER0 IH0 N L AO2', 'ˈmʌðɚɪnˌlɔ'],
    ['judge', 'JH AH1 JH', 'dʒʌdʒ'],
  ])('%s → %s', (_word, arpabet, expected) => {
    expect(toIpa(syllabify(PhoneticTranscription.parse(arpabet)))).toBe(expected);
  });
});
