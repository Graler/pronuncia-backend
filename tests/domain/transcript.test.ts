import { describe, expect, it } from 'vitest';
import { Transcript } from '../../src/domain/value-objects/transcript';

describe('Transcript', () => {
  it('separa o que o reconhecedor ouviu em palavras minúsculas, sem pontuação nas pontas', () => {
    const transcript = Transcript.create('  Think, about "Water"!  ');
    expect(transcript.tokens.map(token => token.text)).toEqual(['think', 'about', 'water']);
    expect(transcript.tokens.map(token => token.word?.value)).toEqual(['think', 'about', 'water']);
  });

  it('troca o apóstrofo tipográfico pelo comum', () => {
    expect(Transcript.create('I’m here').tokens.map(token => token.text)).toEqual(["i'm", 'here']);
  });

  it('guarda como texto cru o que não é palavra (dígitos), sem lançar', () => {
    const [two] = Transcript.create('2 dogs').tokens;
    expect(two.text).toBe('2');
    expect(two.word).toBeNull();
  });

  it.each(['', '   ', '...', '!?'])('recusa quando não ouviu nada (%j)', raw => {
    expect(() => Transcript.create(raw)).toThrowError('Não ouvi nada.');
  });

  it('recusa texto longo demais', () => {
    expect(() => Transcript.create('a '.repeat(201))).toThrowError('no máximo 400');
  });
});
