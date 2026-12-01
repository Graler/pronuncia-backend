import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it, vi } from 'vitest';
import { ApiClaudeModel } from '../../src/infrastructure/ai/api-claude-model';
import { ClaudeTranslator } from '../../src/infrastructure/ai/claude-translator';
import { claudeError, claudeMessage, fakeClaude } from '../support/fake-claude';

const options = { model: 'claude-haiku-5-5', log: () => {} };
const api = (client: Anthropic, custom = options) => new ApiClaudeModel(client, custom);
const translated = (translation: string) => claudeMessage(JSON.stringify({ translation }));

describe('ClaudeTranslator', () => {
  it('devolve a tradução da resposta estruturada', async () => {
    const claude = fakeClaude(() => translated('  Boa sorte!  '));
    expect(await new ClaudeTranslator(api(claude.client)).translate('Break a leg!')).toBe('Boa sorte!');
  });

  it('pede saída estruturada com o modelo configurado, esforço baixo e sem parâmetros de amostragem', async () => {
    const claude = fakeClaude(() => translated('Onde você está?'));
    await new ClaudeTranslator(api(claude.client)).translate('where are you');

    const body = claude.body();
    expect(body.model).toBe('claude-haiku-5-5');
    expect(body.output_config.effort).toBe('low');
    expect(body.output_config.format.type).toBe('json_schema');
    expect(body.system).toContain('português do Brasil');
    expect(body.messages).toEqual([{ role: 'user', content: 'where are you' }]);
    expect(body).not.toHaveProperty('temperature');
    expect(body).not.toHaveProperty('top_p');
    expect(body).not.toHaveProperty('thinking');
  });

  it.each([
    ['recusa', () => claudeMessage('', 'refusal')],
    ['resposta cortada', () => claudeMessage('{"translation": "Boa', 'max_tokens')],
    ['recusa com texto válido', () => claudeMessage('{"translation":"x"}', 'refusal')],
    ['JSON fora do formato', () => claudeMessage('{"outro": 1}')],
    ['tradução vazia', () => translated('  ')],
    ['HTTP 401', () => claudeError(401)],
    ['fetch lançando erro', () => new TypeError('fetch failed')],
  ])('devolve null com %s', async (_label, respond) => {
    expect(await new ClaudeTranslator(api(fakeClaude(respond).client)).translate('where')).toBeNull();
  });

  it('não tenta de novo, para não segurar a pronúncia', async () => {
    const claude = fakeClaude(() => claudeError(500));
    await new ClaudeTranslator(api(claude.client)).translate('where');
    expect(claude.fetch.urls).toHaveLength(1);
  });

  it('registra o motivo da falha, sem o texto buscado', async () => {
    const log = vi.fn();
    const claude = fakeClaude(() => claudeError(401));
    await new ClaudeTranslator(api(claude.client, { ...options, log })).translate('segredo');
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).toContain('401');
    // A mensagem da API diz o que corrigir (chave inválida, sem crédito, modelo errado).
    expect(log.mock.calls[0][0]).toContain('falhou');
    expect(log.mock.calls[0][0]).not.toContain('segredo');
  });
});
