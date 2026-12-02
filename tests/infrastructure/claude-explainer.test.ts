import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { ApiClaudeModel } from '../../src/infrastructure/ai/api-claude-model';
import { ClaudeExplainer } from '../../src/infrastructure/ai/claude-explainer';
import { claudeError, claudeMessage, fakeClaude } from '../support/fake-claude';
import { breakALeg } from '../support/fake-explainer';

const options = { model: 'claude-haiku-5-5', log: () => {} };
const api = (client: Anthropic, custom = options) => new ApiClaudeModel(client, custom);

describe('ClaudeExplainer', () => {
  it('devolve a explicação estruturada', async () => {
    const claude = fakeClaude(() => claudeMessage(JSON.stringify(breakALeg)));
    expect(await new ClaudeExplainer(api(claude.client)).explain('break a leg')).toEqual(breakALeg);

    const body = claude.body();
    expect(body.model).toBe('claude-haiku-5-5');
    expect(body.output_config.effort).toBe('low');
    expect(body.output_config.format.schema.required).toContain('meanings');
    expect(body.system).toContain('IPA');
    expect(body.messages).toEqual([{ role: 'user', content: 'break a leg' }]);
  });

  it('devolve a correção da frase e exige o campo no schema', async () => {
    const claude = fakeClaude(() => claudeMessage(JSON.stringify({ ...breakALeg, correction: 'He goes to school.' })));
    const result = await new ClaudeExplainer(api(claude.client)).explain('he go to school.');
    expect(result?.correction).toBe('He goes to school.');
    expect(claude.body().output_config.format.schema.required).toContain('correction');
    expect(claude.body().system).toContain('correction');
  });

  it.each([['Break a leg.'], ['  break   a leg '], ['BREAK A LEG!']])('correção igual ao texto (%j) vira null', async correction => {
    const claude = fakeClaude(() => claudeMessage(JSON.stringify({ ...breakALeg, correction })));
    expect((await new ClaudeExplainer(api(claude.client)).explain('break a leg'))?.correction).toBeNull();
  });

  it('correção de enchimento ganha mais uma tentativa', async () => {
    const answers = [
      { ...breakALeg, correction: 'placeholder' },
      { ...breakALeg, correction: 'Break a leg!' },
    ];
    const claude = fakeClaude(() => claudeMessage(JSON.stringify(answers.shift())));
    expect(await new ClaudeExplainer(api(claude.client), () => {}).explain('break a leg')).toMatchObject({ correction: null });
    expect(claude.fetch.urls).toHaveLength(2);
  });

  it('tenta uma vez de novo quando o servidor falha', async () => {
    const claude = fakeClaude(() => claudeError(500));
    expect(await new ClaudeExplainer(api(claude.client)).explain('run')).toBeNull();
    expect(claude.fetch.urls).toHaveLength(2);
  });

  it.each([
    ['recusa', () => claudeMessage('', 'refusal')],
    ['resposta cortada', () => claudeMessage('{"translation":', 'max_tokens')],
    ['JSON incompleto', () => claudeMessage('{"translation":"correr"}')],
    ['HTTP 400', () => claudeError(400)],
  ])('devolve null com %s', async (_label, respond) => {
    expect(await new ClaudeExplainer(api(fakeClaude(respond).client)).explain('run')).toBeNull();
  });
});
