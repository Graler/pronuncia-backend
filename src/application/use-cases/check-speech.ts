import { diffPhonemes, PhonemeDiff, wrongSyllables } from '../../domain/services/phoneme-diff';
import { alignWords } from '../../domain/services/speech-alignment';
import { speechHints } from '../../domain/services/speech-hints';
import { Phrase } from '../../domain/value-objects/phrase';
import { HeardToken, Transcript } from '../../domain/value-objects/transcript';
import { Word } from '../../domain/value-objects/word';
import { CheckedWord, CheckSpeechInput, CheckSpeechOutput, SpeechExpected, SpeechHeard } from '../dto/check-speech';
import { PhoneticDictionary } from '../ports/phonetic-dictionary';
import { PronouncedWord, WordPronouncer } from '../services/word-pronouncer';

export class CheckSpeechUseCase {
  private readonly pronouncer: WordPronouncer;

  constructor(dictionary: PhoneticDictionary) {
    this.pronouncer = new WordPronouncer(dictionary);
  }

  async execute(input: CheckSpeechInput): Promise<CheckSpeechOutput> {
    const phrase = Phrase.create(input.text);
    const transcript = Transcript.create(input.heard);

    const steps = alignWords(
      phrase.words.map(word => word.value),
      transcript.tokens.map(token => token.text),
    );
    const words = await Promise.all(
      steps.flatMap(step => {
        if (step.kind === 'extra') return [];
        const expected = phrase.words[step.expected];
        if (step.kind === 'match') return [this.checkMatch(expected)];
        if (step.kind === 'missing') return [this.checkMissing(expected)];
        return [this.checkSubstitution(expected, transcript.tokens[step.heard])];
      }),
    );

    return {
      text: phrase.text,
      heard: transcript.tokens.map(token => token.text).join(' '),
      correct: words.filter(word => word.status === 'correct').length,
      total: words.length,
      words,
      extra: steps.flatMap(step => (step.kind === 'extra' ? [transcript.tokens[step.heard].text] : [])),
    };
  }

  private async checkMatch(expected: Word): Promise<CheckedWord> {
    const pronounced = await this.pronouncer.pronounce(expected);
    return { word: expected.original, status: 'correct', expected: toExpected(pronounced, null), heard: null, hints: [] };
  }

  private async checkMissing(expected: Word): Promise<CheckedWord> {
    const pronounced = await this.pronouncer.pronounce(expected);
    return { word: expected.original, status: 'missing', expected: toExpected(pronounced, null), heard: null, hints: [] };
  }

  private async checkSubstitution(expected: Word, token: HeardToken): Promise<CheckedWord> {
    const [expectedPronounced, heardPronounced] = await Promise.all([
      this.pronouncer.pronounce(expected),
      token.word ? this.pronouncer.pronounce(token.word) : null,
    ]);
    const heard = toHeard(token, heardPronounced);

    if (!expectedPronounced) {
      return { word: expected.original, status: 'mispronounced', expected: null, heard, hints: [] };
    }
    if (!heardPronounced) {
      // Sem como comparar som a som: a palavra inteira conta como errada.
      return {
        word: expected.original,
        status: 'mispronounced',
        expected: toExpected(expectedPronounced, 'all'),
        heard,
        hints: [],
      };
    }

    const diff = diffPhonemes(phonemesOf(expectedPronounced), phonemesOf(heardPronounced));
    // Palavras escritas diferente com os mesmos sons (their x there) estão certas.
    if (diff.identical) {
      return { word: expected.original, status: 'correct', expected: toExpected(expectedPronounced, null), heard: null, hints: [] };
    }
    return {
      word: expected.original,
      status: 'mispronounced',
      expected: toExpected(expectedPronounced, diff),
      heard,
      hints: speechHints({
        expected: expectedPronounced.syllables,
        expectedRespelling: expectedPronounced.pronunciation.respelling.syllables,
        heard: heardPronounced.syllables,
        diff,
      }),
    };
  }
}

function phonemesOf(word: PronouncedWord) {
  return word.syllables.flatMap(syllable => syllable.phonemes);
}

/** `marked`: null não marca sílaba, 'all' marca todas e um diff marca as que têm som errado. */
function toExpected(word: PronouncedWord | null, marked: PhonemeDiff | 'all' | null): SpeechExpected | null {
  if (!word) return null;
  const { respelling, ipa } = word.pronunciation;
  const wrong =
    marked === 'all'
      ? respelling.syllables.map(() => true)
      : marked
        ? wrongSyllables(word.syllables, marked)
        : respelling.syllables.map(() => false);
  return {
    respelling: respelling.text,
    syllables: respelling.syllables.map((syllable, index) => ({ ...syllable, wrong: wrong[index] })),
    ipa,
  };
}

function toHeard(token: HeardToken, pronounced: PronouncedWord | null): SpeechHeard {
  return {
    word: token.text,
    respelling: pronounced?.pronunciation.respelling.text ?? null,
    ipa: pronounced?.pronunciation.ipa ?? null,
  };
}
