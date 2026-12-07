import { WordNotFoundError } from '../../domain/errors/pronunciation-errors';
import { Phrase } from '../../domain/value-objects/phrase';
import { SpecialSound } from '../../domain/value-objects/special-sound';
import { Word } from '../../domain/value-objects/word';
import { GetPronunciationInput, GetPronunciationOutput, WordOutput } from '../dto/get-pronunciation';
import { AudioProvider } from '../ports/audio-provider';
import { PhoneticDictionary } from '../ports/phonetic-dictionary';
import { SpellingSuggester } from '../ports/spelling-suggester';
import { Translator } from '../ports/translator';
import { WordPronouncer } from '../services/word-pronouncer';

export class GetPronunciationUseCase {
  private readonly pronouncer: WordPronouncer;

  constructor(
    dictionary: PhoneticDictionary,
    private readonly audio: AudioProvider,
    private readonly translator: Translator,
    private readonly suggester: SpellingSuggester,
  ) {
    this.pronouncer = new WordPronouncer(dictionary);
  }

  async execute(input: GetPronunciationInput): Promise<GetPronunciationOutput> {
    const phrase = Phrase.create(input.text);

    // Tradução e áudio são complementares: falha neles nunca derruba a pronúncia.
    const [pronounced, translation, audioUrl] = await Promise.all([
      Promise.all(phrase.words.map(word => this.pronounceWord(word))),
      this.translator.translate(phrase.text).catch(() => null),
      phrase.isSingleWord ? this.audio.findAudioUrl(phrase.words[0]).catch(() => null) : Promise.resolve(null),
    ]);

    // A sugestão é complementar: falha nela nunca derruba a pronúncia.
    const suggestion = await this.suggest(phrase, pronounced.map(entry => entry.output.found)).catch(() => null);

    if (!pronounced.some(entry => entry.output.found)) throw new WordNotFoundError(suggestion);

    return {
      text: phrase.text,
      respelling: pronounced.map(entry => (entry.output.found ? entry.output.respelling : entry.output.word)).join(' '),
      words: pronounced.map(entry => entry.output),
      specialSounds: uniqueSounds(pronounced.flatMap(entry => entry.specialSounds)),
      suggestion,
      translation,
      audioUrl,
    };
  }

  /** Troca cada palavra sem pronúncia pelo primeiro candidato que o dicionário sabe pronunciar. */
  private async suggest(phrase: Phrase, found: boolean[]): Promise<string | null> {
    const replacements = new Map<number, string>();
    for (const [index, word] of phrase.words.entries()) {
      // Inicial maiúscula no meio da frase é nome próprio: não é erro de digitação.
      if (found[index] || (index > 0 && word.startsWithUppercase)) continue;
      const candidate = await this.firstPronounceable(word);
      if (candidate) replacements.set(index, candidate);
    }
    return replacements.size > 0 ? phrase.replaceWords(replacements) : null;
  }

  private async firstPronounceable(word: Word): Promise<string | null> {
    for (const candidate of await this.suggester.suggest(word)) {
      if (await this.pronouncer.pronounce(Word.create(candidate))) return word.matchCase(candidate);
    }
    return null;
  }

  private async pronounceWord(word: Word): Promise<{ output: WordOutput; specialSounds: SpecialSound[] }> {
    const pronunciation = (await this.pronouncer.pronounce(word))?.pronunciation;
    if (!pronunciation) return { output: { word: word.original, found: false }, specialSounds: [] };

    const { respelling, ipa } = pronunciation;
    return {
      output: { word: word.original, found: true, respelling: respelling.text, syllables: respelling.syllables, ipa },
      specialSounds: respelling.specialSounds,
    };
  }
}

function uniqueSounds(sounds: SpecialSound[]): SpecialSound[] {
  return sounds.filter((sound, index) => sounds.findIndex(other => other.symbol === sound.symbol) === index);
}
