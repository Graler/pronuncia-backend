import { WordNotFoundError } from '../../domain/errors/pronunciation-errors';
import { combinePronunciations, pronounce, WordPronunciation } from '../../domain/services/pronounce';
import { Phrase } from '../../domain/value-objects/phrase';
import { SpecialSound } from '../../domain/value-objects/special-sound';
import { Word } from '../../domain/value-objects/word';
import { GetPronunciationInput, GetPronunciationOutput, WordOutput } from '../dto/get-pronunciation';
import { AudioProvider } from '../ports/audio-provider';
import { PhoneticDictionary } from '../ports/phonetic-dictionary';
import { SpellingSuggester } from '../ports/spelling-suggester';
import { Translator } from '../ports/translator';

export class GetPronunciationUseCase {
  constructor(
    private readonly dictionary: PhoneticDictionary,
    private readonly audio: AudioProvider,
    private readonly translator: Translator,
    private readonly suggester: SpellingSuggester,
  ) {}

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
      if (await this.findPronunciation(Word.create(candidate))) return word.matchCase(candidate);
    }
    return null;
  }

  private async pronounceWord(word: Word): Promise<{ output: WordOutput; specialSounds: SpecialSound[] }> {
    const pronunciation = await this.findPronunciation(word);
    if (!pronunciation) return { output: { word: word.original, found: false }, specialSounds: [] };

    const { respelling, ipa } = pronunciation;
    return {
      output: { word: word.original, found: true, respelling: respelling.text, syllables: respelling.syllables, ipa },
      specialSounds: respelling.specialSounds,
    };
  }

  /** Tenta a palavra como veio, depois sem aspas nas pontas, depois pelas partes do hífen. */
  private async findPronunciation(word: Word): Promise<WordPronunciation | null> {
    const transcription = await this.dictionary.lookup(word);
    if (transcription) return pronounce(transcription);

    const unquoted = word.withoutOuterQuotes();
    if (unquoted) return this.findPronunciation(unquoted);

    const parts = word.parts();
    if (parts.length === 0) return null;
    const pronounced = await Promise.all(parts.map(part => this.findPronunciation(part)));
    if (pronounced.some(part => part === null)) return null;
    return combinePronunciations(pronounced as WordPronunciation[]);
  }
}

function uniqueSounds(sounds: SpecialSound[]): SpecialSound[] {
  return sounds.filter((sound, index) => sounds.findIndex(other => other.symbol === sound.symbol) === index);
}
