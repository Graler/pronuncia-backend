import { describe, expect, it, vi } from 'vitest';
import { ClaudeExplainer } from '../../src/infrastructure/ai/claude-explainer';
import { ClaudeTranslator } from '../../src/infrastructure/ai/claude-translator';
import { FakeClaudeModel } from '../support/fake-claude-model';
import { breakALeg } from '../support/fake-explainer';

// Visto de verdade: depois de uma resposta recusada pelo formato, o modelo reenviou só enchimento.
const filler = { ...breakALeg, translation: 'placeholder', meanings: [] };

describe('resposta de enchimento na explicação', () => {
  it.each([
    ['tradução "placeholder"', { ...breakALeg, translation: 'placeholder' }],
    ['"placeholder" em um significado', { ...breakALeg, meanings: [{ ...breakALeg.meanings[0], meaning: 'Placeholder.' }] }],
    ['expressão sem nenhum significado', { ...breakALeg, meanings: [] }],
    ['palavra comum sem significado, só com relacionadas', { ...breakALeg, isExpression: false, meanings: [] }],
    ['tradução em branco', { ...breakALeg, translation: '  ' }],
  ])('pede de novo quando vem %s', async (_label, bad) => {
    const claude = new FakeClaudeModel([bad, breakALeg]);
    expect(await new ClaudeExplainer(claude).explain('break a leg')).toEqual(breakALeg);
    expect(claude.calls).toHaveLength(2);
  });

  it('desiste na segunda resposta ruim, sem entregá-la', async () => {
    const log = vi.fn();
    const claude = new FakeClaudeModel([filler]);
    expect(await new ClaudeExplainer(claude, log).explain('break a leg')).toBeNull();
    expect(claude.calls).toHaveLength(2);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('incompleta'));
  });

  it('não repete a chamada que já falhou', async () => {
    const claude = new FakeClaudeModel([null]);
    expect(await new ClaudeExplainer(claude).explain('run')).toBeNull();
    expect(claude.calls).toHaveLength(1);
  });

  it('aceita "placeholder" quando é o texto estudado', async () => {
    const about = { ...breakALeg, translation: 'marcador (placeholder)' };
    const claude = new FakeClaudeModel([about]);
    expect(await new ClaudeExplainer(claude).explain('Placeholder')).toEqual(about);
    expect(claude.calls).toHaveLength(1);
  });

  it('aceita texto sem sentido explicado só com uma dica', async () => {
    const nonsense = {
      ...breakALeg,
      isExpression: false,
      meanings: [],
      usageNotes: ['Isso não é inglês.'],
      relatedExpressions: [],
    };
    expect(await new ClaudeExplainer(new FakeClaudeModel([nonsense])).explain('zzzz')).toEqual(nonsense);
  });
});

describe('resposta de enchimento na tradução', () => {
  it('devolve null, para a tradução reserva entrar', async () => {
    const claude = new FakeClaudeModel([{ translation: 'placeholder' }]);
    expect(await new ClaudeTranslator(claude).translate('break a leg')).toBeNull();
  });

  it('aceita "placeholder" quando é o texto traduzido', async () => {
    const claude = new FakeClaudeModel([{ translation: 'placeholder' }]);
    expect(await new ClaudeTranslator(claude).translate('placeholder')).toBe('placeholder');
  });
});
