import { beforeEach, describe, expect, it } from 'vitest';
import { CoachSpeechUseCase } from '../../src/application/use-cases/coach-speech';
import { AiUnavailableError } from '../../src/application/errors/ai-unavailable-error';
import { InvalidTextError } from '../../src/domain/errors/pronunciation-errors';
import { FakeCoach } from '../support/fake-coach';
import { FakePhoneticDictionary } from '../support/fake-phonetic-dictionary';

describe('CoachSpeechUseCase', () => {
  let coach: FakeCoach;
  let useCase: CoachSpeechUseCase;

  beforeEach(() => {
    coach = new FakeCoach();
    useCase = new CoachSpeechUseCase(
      new FakePhoneticDictionary({ think: 'TH IH1 NG K', sink: 'S IH1 NG K' }),
      coach,
    );
  });

  it('recalcula o IPA no servidor e pede as dicas ao professor', async () => {
    const result = await useCase.execute({ text: 'I think so', mistakes: [{ word: 'think', heard: 'sink' }] });
    expect(coach.calls).toEqual([
      {
        text: 'I think so',
        mistakes: [{ word: 'think', ipa: 'θɪŋk', heard: 'sink', heardIpa: 'sɪŋk' }],
      },
    ]);
    expect(result).toEqual({ tips: [{ word: 'think', tip: 'Dica para think.' }] });
  });

  it('o que foi ouvido sem pronúncia vai sem IPA', async () => {
    await useCase.execute({ text: 'think', mistakes: [{ word: 'think', heard: '2' }] });
    expect(coach.calls[0].mistakes[0]).toMatchObject({ heard: '2', heardIpa: null });
  });

  it('só devolve dicas das palavras pedidas, ignorando as que o professor inventou', async () => {
    coach.result = [
      { word: 'think', tip: 'Língua entre os dentes.' },
      { word: 'other', tip: 'Fora do pedido.' },
    ];
    expect((await useCase.execute({ text: 'think', mistakes: [{ word: 'think', heard: 'sink' }] })).tips).toEqual([
      { word: 'think', tip: 'Língua entre os dentes.' },
    ]);
  });

  it('IA sem resposta: erro de IA indisponível', async () => {
    coach.result = null;
    await expect(useCase.execute({ text: 'think', mistakes: [{ word: 'think', heard: 'sink' }] })).rejects.toBeInstanceOf(
      AiUnavailableError,
    );
  });

  it.each([
    ['sem erros', []],
    ['palavra que não está no texto', [{ word: 'water', heard: 'sink' }]],
    ['erros demais', Array.from({ length: 21 }, () => ({ word: 'think', heard: 'sink' }))],
    ['palavra inválida', [{ word: '2', heard: 'sink' }]],
  ])('recusa %s', async (_label, mistakes) => {
    await expect(useCase.execute({ text: 'think', mistakes })).rejects.toBeInstanceOf(InvalidTextError);
    expect(coach.calls).toEqual([]);
  });
});
