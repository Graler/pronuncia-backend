import { InvalidTextError } from '../errors/pronunciation-errors';

// Letras com apóstrofo opcional (don't, o'clock), em partes unidas por hífen (mother-in-law).
const WORD_PATTERN = /^[a-z']+(?:-[a-z']+)*$/i;
const HAS_LETTER = /[a-z]/i;

export class Word {
  private constructor(
    /** Como o usuário digitou; é o que aparece quando a palavra não tem pronúncia. */
    readonly original: string,
    /** Forma em minúsculas, usada como chave de busca. */
    readonly value: string,
  ) {}

  static create(raw: string): Word {
    if (!WORD_PATTERN.test(raw) || !HAS_LETTER.test(raw)) {
      throw new InvalidTextError('Use apenas letras sem acento, apóstrofo, hífen e pontuação simples.');
    }
    return new Word(raw, raw.toLowerCase());
  }

  /** Como `create`, mas devolve null em vez de lançar: para o que veio de fora e pode não ser uma palavra. */
  static tryCreate(raw: string): Word | null {
    return WORD_PATTERN.test(raw) && HAS_LETTER.test(raw) ? new Word(raw, raw.toLowerCase()) : null;
  }

  get startsWithUppercase(): boolean {
    const first = this.original.replace(/^'+/, '')[0];
    return first !== undefined && first !== first.toLowerCase();
  }

  /** Dá ao candidato o formato de maiúsculas da palavra digitada: WATTER → WATER, Watter → Water. */
  matchCase(candidate: string): string {
    const letters = this.original.replace(/[^a-z]/gi, '');
    if (letters.length > 1 && letters === letters.toUpperCase()) return candidate.toUpperCase();
    return this.startsWithUppercase ? candidate.charAt(0).toUpperCase() + candidate.slice(1) : candidate;
  }

  /** A palavra sem aspas simples nas pontas ('hello' → hello), ou null se não houver aspas para tirar. */
  withoutOuterQuotes(): Word | null {
    const trimmed = this.original.replace(/^'+|'+$/g, '');
    return trimmed === this.original || !HAS_LETTER.test(trimmed) ? null : Word.create(trimmed);
  }

  /** Partes de uma palavra com hífen (self-driving → self, driving); vazio quando não há hífen. */
  parts(): Word[] {
    if (!this.original.includes('-')) return [];
    return this.original.split('-').map(part => Word.create(part));
  }
}
