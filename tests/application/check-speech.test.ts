import { beforeEach, describe, expect, it } from 'vitest';
import { CheckSpeechUseCase } from '../../src/application/use-cases/check-speech';
import { InvalidTextError } from '../../src/domain/errors/pronunciation-errors';
import { FakePhoneticDictionary } from '../support/fake-phonetic-dictionary';

describe('CheckSpeechUseCase', () => {
  let useCase: CheckSpeechUseCase;

  beforeEach(() => {
    useCase = new CheckSpeechUseCase(
      new FakePhoneticDictionary({
        think: 'TH IH1 NG K',
        sink: 'S IH1 NG K',
        about: 'AH0 B AW1 T',
        water: 'W AO1 T ER0',
        where: 'W EH1 R',
        are: 'AA1 R',
        you: 'Y UW1',
        their: 'DH EH1 R',
        there: 'DH EH1 R',
        uh: 'AH1',
        flora: 'F L AO1 R AH0',
      }),
    );
  });

  it('tudo certo: todas as palavras certas, sem sílaba marcada', async () => {
    const result = await useCase.execute({ text: 'Think about water!', heard: 'think about water' });
    expect(result.correct).toBe(3);
    expect(result.total).toBe(3);
    expect(result.heard).toBe('think about water');
    expect(result.words.map(word => word.status)).toEqual(['correct', 'correct', 'correct']);
    expect(result.words[0]).toEqual({
      word: 'Think',
      status: 'correct',
      expected: {
        respelling: 'THÍNK',
        syllables: [{ text: 'THÍNK', stressed: true, wrong: false }],
        ipa: 'θɪŋk',
      },
      heard: null,
      hints: [],
    });
    expect(result.extra).toEqual([]);
  });

  it('palavra trocada: mostra a sílaba errada, o que foi ouvido e a dica do som especial', async () => {
    const result = await useCase.execute({ text: 'think about water', heard: 'sink about water' });
    expect(result.correct).toBe(2);
    expect(result.words[0]).toEqual({
      word: 'think',
      status: 'mispronounced',
      expected: {
        respelling: 'THÍNK',
        syllables: [{ text: 'THÍNK', stressed: true, wrong: true }],
        ipa: 'θɪŋk',
      },
      heard: { word: 'sink', respelling: 'SÍNK', ipa: 'sɪŋk' },
      hints: ['"th": língua entre os dentes, sopro sem voz'],
    });
    expect(result.words[1].status).toBe('correct');
  });

  it('palavras diferentes com os mesmos sons contam como certas (their x there)', async () => {
    const result = await useCase.execute({ text: 'their', heard: 'there' });
    expect(result.words[0].status).toBe('correct');
    expect(result.correct).toBe(1);
  });

  it('palavra que não foi dita aparece como faltando, com a pronúncia esperada', async () => {
    const result = await useCase.execute({ text: 'where are you', heard: 'where you' });
    expect(result.correct).toBe(2);
    expect(result.total).toBe(3);
    expect(result.words[1]).toMatchObject({ word: 'are', status: 'missing', heard: null, hints: [] });
    expect(result.words[1].expected?.respelling).toBe('ÁR');
  });

  it('palavra dita a mais vai para a lista de sobras', async () => {
    const result = await useCase.execute({ text: 'where are you', heard: 'where are uh you' });
    expect(result.extra).toEqual(['uh']);
    expect(result.correct).toBe(3);
  });

  it('o que foi ouvido e não é palavra do inglês deixa todas as sílabas erradas', async () => {
    const result = await useCase.execute({ text: 'water', heard: '2' });
    const [word] = result.words;
    expect(word.status).toBe('mispronounced');
    expect(word.heard).toEqual({ word: '2', respelling: null, ipa: null });
    expect(word.expected?.syllables.every(syllable => syllable.wrong)).toBe(true);
  });

  it('palavra esperada fora do dicionário: certa se o texto bate, senão errada sem sílabas', async () => {
    const right = await useCase.execute({ text: 'Floripa', heard: 'floripa' });
    expect(right.words[0]).toMatchObject({ status: 'correct', expected: null });

    const wrong = await useCase.execute({ text: 'Floripa', heard: 'flora' });
    expect(wrong.words[0]).toMatchObject({
      status: 'mispronounced',
      expected: null,
      heard: { word: 'flora', respelling: 'FLÓ-râ' },
    });
  });

  it('não ouviu nada: erro de texto inválido', async () => {
    await expect(useCase.execute({ text: 'water', heard: '  ' })).rejects.toBeInstanceOf(InvalidTextError);
  });

  it('texto a estudar inválido: erro de texto inválido', async () => {
    await expect(useCase.execute({ text: 'água', heard: 'water' })).rejects.toBeInstanceOf(InvalidTextError);
  });
});
