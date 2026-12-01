import { describe, expect, it } from 'vitest';
import { combinePronunciations, pronounce } from '../../src/domain/services/pronounce';
import { PhoneticTranscription } from '../../src/domain/value-objects/phonetic-transcription';
import { SPECIAL_SOUNDS } from '../../src/domain/value-objects/special-sound';

describe('pronounce', () => {
  it('junta grafia portuguesa e IPA da palavra', () => {
    expect(pronounce(PhoneticTranscription.parse('W AO1 T ER0'))).toEqual({
      respelling: {
        text: 'UÓ-rer',
        syllables: [
          { text: 'UÓ', stressed: true },
          { text: 'rer', stressed: false },
        ],
        specialSounds: [SPECIAL_SOUNDS.r],
      },
      ipa: 'ˈwɔtɚ',
    });
  });
});

describe('combinePronunciations', () => {
  it('junta as partes de um composto com hífen', () => {
    const combined = combinePronunciations([
      pronounce(PhoneticTranscription.parse('S EH1 L F')),
      pronounce(PhoneticTranscription.parse('D R AY1 V IH0 NG')),
    ]);
    expect(combined.respelling.text).toBe('SÉLF-DRÁI-ving');
    expect(combined.respelling.syllables.map(s => s.text)).toEqual(['SÉLF', 'DRÁI', 'ving']);
    expect(combined.respelling.specialSounds).toEqual([SPECIAL_SOUNDS.r]);
    expect(combined.ipa).toBe('sɛlf-ˈdraɪvɪŋ');
  });
});
