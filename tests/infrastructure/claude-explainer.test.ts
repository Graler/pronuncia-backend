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
