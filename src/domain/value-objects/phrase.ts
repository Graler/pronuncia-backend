import { InvalidTextError } from '../errors/pronunciation-errors';
import { Word } from './word';

const MAX_LENGTH = 200;
const ALLOWED_CHARS = /^[A-Za-z' \-.,!?;:]+$/;
const WORD_SEPARATOR = /[\s.,!?;:]+/;
const WORD_TOKEN = /[^\s.,!?;:]+/g;
// Teclados de celular e de macOS trocam ' pelo apóstrofo tipográfico.
const TYPOGRAPHIC_APOSTROPHES = /[‘’]/g;

export class Phrase {
  private constructor(
    /** Texto original sem espaços nas pontas, com a pontuação: é o que vai para a tradução. */
    readonly text: string,
    readonly words: readonly Word[],
  ) {}

  static create(raw: string): Phrase {
    const text = raw.replace(TYPOGRAPHIC_APOSTROPHES, "'").trim();
    if (text === '') throw new InvalidTextError('Digite uma palavra ou frase em inglês.');
    if (text.length > MAX_LENGTH) throw new InvalidTextError(`O texto aceita no máximo ${MAX_LENGTH} caracteres.`);
    if (!ALLOWED_CHARS.test(text)) {
      throw new InvalidTextError('Use apenas letras sem acento, apóstrofo, hífen e pontuação simples.');
    }

    const words = text
      .split(WORD_SEPARATOR)
      .filter(token => token !== '')
      .map(token => Word.create(token));
    if (words.length === 0) throw new InvalidTextError('Digite uma palavra ou frase em inglês.');

    return new Phrase(text, words);
  }

  /** O texto com as palavras dos índices dados trocadas; pontuação e espaços ficam como estavam. */
  replaceWords(replacements: ReadonlyMap<number, string>): string {
    let index = 0;
    return this.text.replace(WORD_TOKEN, token => replacements.get(index++) ?? token);
  }

  get isSingleWord(): boolean {
    return this.words.length === 1;
  }
}
