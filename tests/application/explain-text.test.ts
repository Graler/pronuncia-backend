import { describe, expect, it } from 'vitest';
import { AiUnavailableError } from '../../src/application/errors/ai-unavailable-error';
import { ExplainTextUseCase } from '../../src/application/use-cases/explain-text';
import { InvalidTextError } from '../../src/domain/errors/pronunciation-errors';
import { breakALeg, FakeExplainer } from '../support/fake-explainer';

describe('ExplainTextUseCase', () => {
  it('devolve a explicação do texto já normalizado', async () => {
    const explainer = new FakeExplainer();
    const output = await new ExplainTextUseCase(explainer).execute({ text: '  break a leg  ' });
    expect(output).toEqual(breakALeg);
    expect(explainer.calls).toEqual(['break a leg']);
  });

  it('não chama a IA com texto inválido', async () => {
    const explainer = new FakeExplainer();
    await expect(new ExplainTextUseCase(explainer).execute({ text: 'água' })).rejects.toThrow(InvalidTextError);
    expect(explainer.calls).toEqual([]);
  });

  it('avisa quando a IA não está disponível', async () => {
    await expect(new ExplainTextUseCase(new FakeExplainer(null)).execute({ text: 'run' })).rejects.toThrow(
      AiUnavailableError,
    );
  });
});
