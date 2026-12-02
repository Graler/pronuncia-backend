import { describe, expect, it } from 'vitest';
import { InvalidTextError } from '../../src/domain/errors/pronunciation-errors';
import { Phrase } from '../../src/domain/value-objects/phrase';
import { Word } from '../../src/domain/value-objects/word';

describe('Phrase', () => {
  it('separa palavras ignorando pontuação e mantendo o texto original', () => {
    const phrase = Phrase.create('  Where are you, Floripa?  ');
    expect(phrase.text).toBe('Where are you, Floripa?');
    expect(phrase.words.map(w => w.original)).toEqual(['Where', 'are', 'you', 'Floripa']);
    expect(phrase.words.map(w => w.value)).toEqual(['where', 'are', 'you', 'floripa']);
    expect(phrase.isSingleWord).toBe(false);
  });

  it('trata contrações e hífen como uma palavra só', () => {
    expect(Phrase.create("don't stop, mother-in-law").words.map(w => w.value)).toEqual(["don't", 'stop', 'mother-in-law']);
  });

  it('troca palavras por índice mantendo pontuação e espaços', () => {
    const phrase = Phrase.create('Wher are  you, Floripa?');
    expect(phrase.replaceWords(new Map([[0, 'Where'], [3, 'Flora']]))).toBe('Where are  you, Flora?');
  });

  it('normaliza o apóstrofo tipográfico', () => {
    expect(Phrase.create('don’t').words[0].value).toBe("don't");
  });

  it('reconhece palavra única mesmo com pontuação', () => {
    expect(Phrase.create('WATER!').isSingleWord).toBe(true);
  });

  it.each(['', '   ', '?!', 'a'.repeat(201), '2 cats', 'café', 'olá mundo', '<script>', "' -"])('recusa %j com invalid_text', raw => {
    expect(() => Phrase.create(raw)).toThrow(InvalidTextError);
  });

  it('aceita exatamente 200 caracteres', () => {
    expect(() => Phrase.create('a'.repeat(200))).not.toThrow();
  });

  it('expõe o código invalid_text e uma mensagem em português', () => {
    try {
      Phrase.create('2 cats');
      expect.unreachable();
    } catch (error) {
      expect((error as InvalidTextError).code).toBe('invalid_text');
      expect((error as InvalidTextError).message).toBe('Use apenas letras sem acento, apóstrofo, hífen e pontuação simples.');
    }
  });
});

describe('Word', () => {
  it('oferece a palavra sem aspas simples nas pontas', () => {
    expect(Word.create("'hello'").withoutOuterQuotes()?.value).toBe('hello');
    expect(Word.create("don't").withoutOuterQuotes()).toBeNull();
  });

  it('separa as partes de uma palavra com hífen', () => {
    expect(Word.create('Self-Driving').parts().map(w => w.value)).toEqual(['self', 'driving']);
    expect(Word.create('water').parts()).toEqual([]);
  });
});
