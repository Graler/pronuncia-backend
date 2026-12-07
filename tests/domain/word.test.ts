import { describe, expect, it } from 'vitest';
import { Word } from '../../src/domain/value-objects/word';

describe('Word', () => {
  it.each([
    ['Watter', 'Water'],
    ['WATTER', 'WATER'],
    ['watter', 'water'],
  ])('passa o formato de maiúsculas de %s para o candidato (%s)', (typed, expected) => {
    expect(Word.create(typed).matchCase('water')).toBe(expected);
  });

  it('reconhece palavra que começa com maiúscula', () => {
    expect(Word.create('Floripa').startsWithUppercase).toBe(true);
    expect(Word.create('floripa').startsWithUppercase).toBe(false);
  });

  it('tryCreate devolve a palavra válida ou null, sem lançar', () => {
    expect(Word.tryCreate('Water')?.value).toBe('water');
    expect(Word.tryCreate('2')).toBeNull();
    expect(Word.tryCreate('água')).toBeNull();
  });
});
