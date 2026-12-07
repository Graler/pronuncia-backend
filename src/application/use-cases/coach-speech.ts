import { InvalidTextError } from '../../domain/errors/pronunciation-errors';
import { Phrase } from '../../domain/value-objects/phrase';
import { Transcript } from '../../domain/value-objects/transcript';
import { Word } from '../../domain/value-objects/word';
import { CoachSpeechInput, CoachSpeechOutput } from '../dto/check-speech';
import { AiUnavailableError } from '../errors/ai-unavailable-error';
import { PhoneticDictionary } from '../ports/phonetic-dictionary';
import { PronunciationCoach, SpeechMistake } from '../ports/pronunciation-coach';
import { WordPronouncer } from '../services/word-pronouncer';

const MAX_MISTAKES = 20;

export class CoachSpeechUseCase {
  private readonly pronouncer: WordPronouncer;

  constructor(
    dictionary: PhoneticDictionary,
    private readonly coach: PronunciationCoach,
  ) {
    this.pronouncer = new WordPronouncer(dictionary);
  }

  async execute(input: CoachSpeechInput): Promise<CoachSpeechOutput> {
    const phrase = Phrase.create(input.text);
    if (input.mistakes.length === 0) throw new InvalidTextError('Informe as palavras que saíram erradas.');
    if (input.mistakes.length > MAX_MISTAKES) {
      throw new InvalidTextError(`São aceitas no máximo ${MAX_MISTAKES} palavras por vez.`);
    }

    const inPhrase = new Set(phrase.words.map(word => word.value));
    // O IPA vem do servidor: o que o cliente manda é só a palavra e o que foi ouvido.
    const mistakes: SpeechMistake[] = await Promise.all(
      input.mistakes.map(async mistake => {
        const word = Word.create(mistake.word);
        if (!inPhrase.has(word.value)) throw new InvalidTextError('A palavra não está no texto estudado.');
        const { tokens } = Transcript.create(mistake.heard);
        const [expected, heard] = await Promise.all([
          this.pronouncer.pronounce(word),
          tokens.length === 1 && tokens[0].word ? this.pronouncer.pronounce(tokens[0].word) : null,
        ]);
        return {
          word: word.value,
          ipa: expected?.pronunciation.ipa ?? null,
          heard: tokens.map(token => token.text).join(' '),
          heardIpa: heard?.pronunciation.ipa ?? null,
        };
      }),
    );

    const tips = await this.coach.tips(phrase.text, mistakes);
    if (!tips) throw new AiUnavailableError();
    const asked = new Set(mistakes.map(mistake => mistake.word));
    return { tips: tips.filter(tip => asked.has(tip.word)) };
  }
}
