import { WordNotFoundError } from '../../domain/errors/pronunciation-errors';
import { combinePronunciations, pronounce, WordPronunciation } from '../../domain/services/pronounce';
import { Phrase } from '../../domain/value-objects/phrase';
import { SpecialSound } from '../../domain/value-objects/special-sound';
import { Word } from '../../domain/value-objects/word';
import { GetPronunciationInput, GetPronunciationOutput, WordOutput } from '../dto/get-pronunciation';
import { AudioProvider } from '../ports/audio-provider';
import { PhoneticDictionary } from '../ports/phonetic-dictionary';
import { Translator } from '../ports/translator';

export class GetPronunciationUseCase {
  constructor(
    private readonly dictionary: PhoneticDictionary,
    private readonly audio: AudioProvider,
    private readonly translator: Translator,
  ) {}

  async execute(input: GetPronunciationInput): Promise<GetPronunciationOutput> {
    const phrase = Phrase.create(input.text);

    // Tradução e áudio são complementares: falha neles nunca derruba a pronúncia.
    const [pronounced, translation, audioUrl] = await Promise.all([
      Promise.all(phrase.words.map(word => this.pronounceWord(word))),
      this.translator.translate(phrase.text).catch(() => null),
      phrase.isSingleWord ? this.audio.findAudioUrl(phrase.words[0]).catch(() => null) : Promise.resolve(null),
    ]);

    if (!pronounced.some(entry => entry.output.found)) throw new WordNotFoundError();

    return {
      text: phrase.text,
      respelling: pronounced.map(entry => (entry.output.found ? entry.output.respelling : entry.output.word)).join(' '),
      words: pronounced.map(entry => entry.output),
      specialSounds: uniqueSounds(pronounced.flatMap(entry => entry.specialSounds)),
      translation,
      audioUrl,
    };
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
