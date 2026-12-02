import { GetPronunciationOutput } from '../../../application/dto/get-pronunciation';

export function presentPronunciation(output: GetPronunciationOutput) {
  return {
    text: output.text,
    respelling: output.respelling,
    words: output.words.map(word =>
      word.found
        ? { word: word.word, found: true, respelling: word.respelling, syllables: word.syllables, ipa: word.ipa }
        : { word: word.word, found: false },
    ),
    specialSounds: output.specialSounds.map(sound => ({ symbol: sound.symbol, hint: sound.hint })),
    suggestion: output.suggestion,
    translation: output.translation,
    audioUrl: output.audioUrl,
  };
}
