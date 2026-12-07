import { combinePronunciations, pronounce, WordPronunciation } from '../../domain/services/pronounce';
import { syllabify } from '../../domain/services/syllabifier';
import { Syllable } from '../../domain/value-objects/syllable';
import { Word } from '../../domain/value-objects/word';
import { PhoneticDictionary } from '../ports/phonetic-dictionary';

export interface PronouncedWord {
  pronunciation: WordPronunciation;
  /** As sílabas em fonemas, na mesma ordem das sílabas da grafia: servem para comparar com a fala. */
  syllables: Syllable[];
}

/** Acha a pronúncia de uma palavra no dicionário, com as mesmas saídas da busca e da conferência da fala. */
export class WordPronouncer {
  constructor(private readonly dictionary: PhoneticDictionary) {}

  /** Tenta a palavra como veio, depois sem aspas nas pontas, depois pelas partes do hífen. */
  async pronounce(word: Word): Promise<PronouncedWord | null> {
    const transcription = await this.dictionary.lookup(word);
    if (transcription) return { pronunciation: pronounce(transcription), syllables: syllabify(transcription) };

    const unquoted = word.withoutOuterQuotes();
    if (unquoted) return this.pronounce(unquoted);

    const parts = word.parts();
    if (parts.length === 0) return null;
    const pronounced = await Promise.all(parts.map(part => this.pronounce(part)));
    if (pronounced.some(part => part === null)) return null;
    const found = pronounced as PronouncedWord[];
    return {
      pronunciation: combinePronunciations(found.map(part => part.pronunciation)),
      syllables: found.flatMap(part => part.syllables),
    };
  }
}
