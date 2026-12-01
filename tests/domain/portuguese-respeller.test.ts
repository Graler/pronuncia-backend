import { describe, expect, it } from 'vitest';
import { respell } from '../../src/domain/services/portuguese-respeller';
import { syllabify } from '../../src/domain/services/syllabifier';
import { PhoneticTranscription } from '../../src/domain/value-objects/phonetic-transcription';
import { SPECIAL_SOUNDS } from '../../src/domain/value-objects/special-sound';

const respellArpabet = (arpabet: string) => respell(syllabify(PhoneticTranscription.parse(arpabet)));

describe('respell', () => {
  const golden: [string, string, string][] = [
    ['where', 'W EH1 R', 'UÉR'],
    ['water', 'W AO1 T ER0', 'UÓ-rer'],
    ['better', 'B EH1 T ER0', 'BÉ-rer'],
    ['think', 'TH IH1 NG K', 'THÍNK'],
    ['the', 'DH AH0', 'dhâ'],
    ['hello', 'HH AH0 L OW1', 'hâ-LÔU'],
    ['car', 'K AA1 R', 'KÁR'],
    ['computer', 'K AH0 M P Y UW1 T ER0', 'kâm-PIÚ-rer'],
    ['she', 'SH IY1', 'CHÍ'],
    ['judge', 'JH AH1 JH', 'DJÂDJ'],
    ['church', 'CH ER1 CH', 'TCHÊRTCH'],
    ['day', 'D EY1', 'DÊI'],
    ['boy', 'B OY1', 'BÓI'],
    ['now', 'N AW1', 'NÁU'],
    ['my', 'M AY1', 'MÁI'],
    ['go', 'G OW1', 'GÔU'],
    ['cat', 'K AE1 T', 'KÉT'],
    ['yes', 'Y EH1 S', 'IÉS'],
    ['are', 'AA1 R', 'ÁR'],
    ['you', 'Y UW1', 'IÚ'],
    // regras extras
    ['ok', 'OW1 K EY1', 'ÔU-KÊI'],
    ['hotel', 'HH OW0 T EH1 L', 'hôu-TÉL'],
    ['winter', 'W IH1 N T ER0', 'UÍN-ter'],
    ['body', 'B AA1 D IY0', 'BÁ-ri'],
    ['gift', 'G IH1 F T', 'GUÍFT'],
    ['basket', 'B AE1 S K AH0 T', 'BÉS-kât'],
    ['sing', 'S IH1 NG', 'SÍNG'],
    // sem flap antes do "n" silábico (didn't, button): o americano usa parada glotal, não "r"
    ["didn't", 'D IH1 D AH0 N T', 'DÍ-dânt'],
    ['button', 'B AH1 T AH0 N', 'BÂ-tân'],
    ['important', 'IH2 M P AO1 R T AH0 N T', 'im-PÓR-tânt'],
    // antes do "l" silábico o flap continua
    ['total', 'T OW1 T AH0 L', 'TÔU-râl'],
  ];

  it.each(golden)('%s → %s', (_word, arpabet, expected) => {
    expect(respellArpabet(arpabet).text).toBe(expected);
  });

  it('marca a sílaba tônica', () => {
    expect(respellArpabet('W AO1 T ER0').syllables).toEqual([
      { text: 'UÓ', stressed: true },
      { text: 'rer', stressed: false },
    ]);
  });

  it.each([
    ['think', 'TH IH1 NG K', ['th']],
    ['hello', 'HH AH0 L OW1', ['h']],
    ['water: ER conta como r americano', 'W AO1 T ER0', ['r']],
    ['better: o flap não conta, só o ER', 'B EH1 T ER0', ['r']],
    ['body: só flap, sem r americano', 'B AA1 D IY0', []],
    ['cat', 'K AE1 T', []],
    ['the other: em ordem e sem repetir', 'DH AH0 AH1 DH ER0', ['dh', 'r']],
  ])('sons especiais de %s', (_label, arpabet, expected) => {
    expect(respellArpabet(arpabet).specialSounds.map(sound => sound.symbol)).toEqual(expected);
  });

  it('cada som especial traz a dica em português', () => {
    expect(respellArpabet('TH IH1 NG K').specialSounds).toEqual([SPECIAL_SOUNDS.th]);
    expect(SPECIAL_SOUNDS.r.hint).toBe('r americano: ponta da língua curvada, sem tocar o céu da boca');
  });
});
