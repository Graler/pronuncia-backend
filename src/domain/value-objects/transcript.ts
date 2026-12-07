import { InvalidTextError } from '../errors/pronunciation-errors';
import { Word } from './word';

const MAX_LENGTH = 400;
const TYPOGRAPHIC_APOSTROPHES = /[‘’]/g;
// Pontuação e aspas que o reconhecedor deixa colada na palavra.
const EDGE_PUNCTUATION = /^[^a-z0-9']+|[^a-z0-9']+$/gi;

/** Uma palavra ouvida; `word` é null quando não é uma palavra do inglês (um dígito, por exemplo). */
export interface HeardToken {
  readonly text: string;
  readonly word: Word | null;
}

/** O que o reconhecedor de voz ouviu do aluno. */
export class Transcript {
  private constructor(readonly tokens: readonly HeardToken[]) {}

  static create(raw: string): Transcript {
    const text = raw.replace(TYPOGRAPHIC_APOSTROPHES, "'").trim();
    if (text.length > MAX_LENGTH) throw new InvalidTextError(`A fala aceita no máximo ${MAX_LENGTH} caracteres.`);

    const tokens = text
      .split(/\s+/)
      .map(token => token.replace(EDGE_PUNCTUATION, '').toLowerCase())
      .filter(token => token !== '')
      .map(token => ({ text: token, word: Word.tryCreate(token) }));
    if (tokens.length === 0) throw new InvalidTextError('Não ouvi nada.');

    return new Transcript(tokens);
  }
}
