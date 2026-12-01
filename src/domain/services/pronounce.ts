import { PhoneticTranscription } from '../value-objects/phonetic-transcription';
import { Respelling } from '../value-objects/respelling';
import { SpecialSound } from '../value-objects/special-sound';
import { toIpa } from './ipa-transcriber';
import { respell } from './portuguese-respeller';
import { syllabify } from './syllabifier';

export interface WordPronunciation {
  respelling: Respelling;
  ipa: string;
}

export function pronounce(transcription: PhoneticTranscription): WordPronunciation {
  const syllables = syllabify(transcription);
  return { respelling: respell(syllables), ipa: toIpa(syllables) };
}

/** Une as pronúncias das partes de um composto com hífen (self-driving → SÉLF-DRÁI-ving). */
export function combinePronunciations(parts: WordPronunciation[]): WordPronunciation {
  const sounds: SpecialSound[] = [];
  for (const sound of parts.flatMap(part => part.respelling.specialSounds)) {
    if (!sounds.some(existing => existing.symbol === sound.symbol)) sounds.push(sound);
  }
  return {
    respelling: {
      text: parts.map(part => part.respelling.text).join('-'),
      syllables: parts.flatMap(part => part.respelling.syllables),
      specialSounds: sounds,
    },
    ipa: parts.map(part => part.ipa).join('-'),
  };
}
