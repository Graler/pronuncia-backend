import { CheckedWord, CheckSpeechOutput, CoachSpeechOutput } from '../../../application/dto/check-speech';

function presentWord(word: CheckedWord) {
  return {
    word: word.word,
    status: word.status,
    expected: word.expected && {
      respelling: word.expected.respelling,
      syllables: word.expected.syllables.map(syllable => ({
        text: syllable.text,
        stressed: syllable.stressed,
        wrong: syllable.wrong,
      })),
      ipa: word.expected.ipa,
    },
    heard: word.heard && { word: word.heard.word, respelling: word.heard.respelling, ipa: word.heard.ipa },
    hints: [...word.hints],
  };
}

export function presentSpeechCheck(output: CheckSpeechOutput) {
  return {
    text: output.text,
    heard: output.heard,
    correct: output.correct,
    total: output.total,
    words: output.words.map(presentWord),
    extra: [...output.extra],
  };
}

export function presentSpeechTips(output: CoachSpeechOutput) {
  return { tips: output.tips.map(({ word, tip }) => ({ word, tip })) };
}
