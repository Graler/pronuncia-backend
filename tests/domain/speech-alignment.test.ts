import { describe, expect, it } from 'vitest';
import { alignWords } from '../../src/domain/services/speech-alignment';

describe('alignWords', () => {
  it('casa palavras iguais na ordem', () => {
    expect(alignWords(['where', 'are', 'you'], ['where', 'are', 'you'])).toEqual([
      { kind: 'match', expected: 0, heard: 0 },
      { kind: 'match', expected: 1, heard: 1 },
      { kind: 'match', expected: 2, heard: 2 },
    ]);
  });

  it('troca de uma palavra vira substituição na mesma posição', () => {
    expect(alignWords(['think', 'about', 'water'], ['sink', 'about', 'water'])).toEqual([
      { kind: 'substitution', expected: 0, heard: 0 },
      { kind: 'match', expected: 1, heard: 1 },
      { kind: 'match', expected: 2, heard: 2 },
    ]);
  });

  it('palavra que não foi dita fica como faltando', () => {
    expect(alignWords(['where', 'are', 'you'], ['where', 'you'])).toEqual([
      { kind: 'match', expected: 0, heard: 0 },
      { kind: 'missing', expected: 1 },
      { kind: 'match', expected: 2, heard: 1 },
    ]);
  });

  it('palavra dita a mais fica como sobra', () => {
    expect(alignWords(['where', 'you'], ['where', 'are', 'you'])).toEqual([
      { kind: 'match', expected: 0, heard: 0 },
      { kind: 'extra', heard: 1 },
      { kind: 'match', expected: 1, heard: 2 },
    ]);
  });

  it('no mesmo trecho, pareia por posição e o resto vira faltando ou sobra', () => {
    expect(alignWords(['a', 'b', 'c'], ['x'])).toEqual([
      { kind: 'substitution', expected: 0, heard: 0 },
      { kind: 'missing', expected: 1 },
      { kind: 'missing', expected: 2 },
    ]);
    expect(alignWords(['a'], ['x', 'y'])).toEqual([
      { kind: 'substitution', expected: 0, heard: 0 },
      { kind: 'extra', heard: 1 },
    ]);
  });

  it('sem nada ouvido, tudo falta', () => {
    expect(alignWords(['a', 'b'], [])).toEqual([
      { kind: 'missing', expected: 0 },
      { kind: 'missing', expected: 1 },
    ]);
  });
});
