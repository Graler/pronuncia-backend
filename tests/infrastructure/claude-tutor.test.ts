import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { Conversation } from '../../src/domain/value-objects/conversation';
import { ApiClaudeModel } from '../../src/infrastructure/ai/api-claude-model';
import { ClaudeTutor } from '../../src/infrastructure/ai/claude-tutor';
import { claudeError, claudeMessage, fakeClaude } from '../support/fake-claude';

const options = { model: 'claude-haiku-5-5', log: () => {} };
const api = (client: Anthropic, custom = options) => new ApiClaudeModel(client, custom);
const messages = [
  { role: 'user' as const, content: 'O que significa?' },
  { role: 'assistant' as const, content: 'Boa sorte.' },
  { role: 'user' as const, content: 'É formal?' },
];
const conversation = Conversation.create(messages);

describe('ClaudeTutor', () => {
  it('devolve o texto da resposta', async () => {
    const claude = fakeClaude(() => claudeMessage('  Não, é informal.  '));
    expect(await new ClaudeTutor(api(claude.client)).reply('break a leg', conversation)).toBe('Não, é informal.');
  });

  it('manda o texto estudado no system e a conversa como mensagens', async () => {
    const claude = fakeClaude(() => claudeMessage('ok'));
    await new ClaudeTutor(api(claude.client)).reply('break a leg', conversation);

    const body = claude.body();
    expect(body.system).toContain('break a leg');
    expect(body.messages).toEqual(messages);
    expect(body.output_config).toEqual({ effort: 'medium' });
    expect(body).not.toHaveProperty('temperature');
  });

  it.each([
    ['recusa', () => claudeMessage('não posso', 'refusal')],
    ['resposta cortada', () => claudeMessage('Não, é', 'max_tokens')],
    ['resposta vazia', () => claudeMessage('   ')],
    ['HTTP 400', () => claudeError(400)],
    ['fetch lançando erro', () => new TypeError('fetch failed')],
  ])('devolve null com %s', async (_label, respond) => {
    expect(await new ClaudeTutor(api(fakeClaude(respond).client)).reply('run', conversation)).toBeNull();
  });
});
