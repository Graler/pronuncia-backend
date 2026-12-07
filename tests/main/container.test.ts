import { describe, expect, it, vi, afterEach } from 'vitest';
import { createAdapters, describeAi } from '../../src/main/container';
import { Conversation } from '../../src/domain/value-objects/conversation';
import { Word } from '../../src/domain/value-objects/word';
import { envSchema } from '../../src/shared/config/env';
import { claudeError, claudeMessage } from '../support/fake-claude';
import { cliOutput, fakeCommand } from '../support/fake-command';
import { fakeFetch, json } from '../support/fake-fetch';

const myMemory = () => json({ responseData: { translatedText: 'literal' }, responseStatus: 200 });
const conversation = Conversation.create([{ role: 'user', content: 'oi' }]);

describe('createAdapters', () => {
  afterEach(() => vi.restoreAllMocks());

  it('usa o Haiku 5.5 como modelo padrão', () => {
    expect(envSchema.parse({}).CLAUDE_MODEL).toBe('claude-haiku-5-5');
    expect(envSchema.parse({ ANTHROPIC_API_KEY: '', CLAUDE_MODEL: '' })).toMatchObject({
      ANTHROPIC_API_KEY: undefined,
      CLAUDE_MODEL: 'claude-haiku-5-5',
    });
  });

  it('sugere a grafia certa com a lista de frequência real', async () => {
    const adapters = createAdapters(envSchema.parse({}), fakeFetch(myMemory).fn);
    expect(await adapters.spellingSuggester.suggest(Word.create('watter'))).toContain('water');
  });

  it('sem chave, traduz só pelo MyMemory e deixa a IA indisponível', async () => {
    const fetch = fakeFetch(myMemory);
    const adapters = createAdapters(envSchema.parse({}), fetch.fn);

    expect(await adapters.translator.translate('where')).toBe('literal');
    expect(await adapters.explainer.explain('where')).toBeNull();
    expect(await adapters.tutor.reply('where', conversation)).toBeNull();
    expect(await adapters.coach.tips('think', [{ word: 'think', ipa: null, heard: 'sink', heardIpa: null }])).toBeNull();
    expect(fetch.urls).toHaveLength(1);
    expect(fetch.urls[0]).toContain('mymemory');
  });

  it('com chave, traduz pelo Claude', async () => {
    const fetch = fakeFetch(() => claudeMessage('{"translation":"natural"}'));
    const adapters = createAdapters(envSchema.parse({ ANTHROPIC_API_KEY: 'chave' }), fetch.fn);

    expect(await adapters.translator.translate('where')).toBe('natural');
    expect(fetch.urls[0]).toContain('/v1/messages');
  });

  it('com chave, as dicas de fala vêm do Claude', async () => {
    const fetch = fakeFetch(() => claudeMessage('{"tips":[{"word":"think","tip":"Língua entre os dentes."}]}'));
    const adapters = createAdapters(envSchema.parse({ ANTHROPIC_API_KEY: 'chave' }), fetch.fn);

    expect(await adapters.coach.tips('think', [{ word: 'think', ipa: null, heard: 'sink', heardIpa: null }])).toEqual([
      { word: 'think', tip: 'Língua entre os dentes.' },
    ]);
    expect(fetch.urls[0]).toContain('/v1/messages');
  });

  it('não deixa a tradução reserva esconder o Claude depois que ele volta', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    let claudeDown = true;
    let asked = '';
    const fetch = fakeFetch(() => {
      if (asked.includes('mymemory')) return myMemory();
      return claudeDown ? claudeError(500) : claudeMessage('{"translation":"natural"}');
    });
    const routed = (async (input: string | URL | Request, init?: RequestInit) => {
      asked = String(input);
      return fetch.fn(input, init);
    }) as typeof globalThis.fetch;
    const adapters = createAdapters(envSchema.parse({ ANTHROPIC_API_KEY: 'chave' }), routed);

    expect(await adapters.translator.translate('where')).toBe('literal');
    claudeDown = false;
    expect(await adapters.translator.translate('where')).toBe('natural');
  });

  it('com a assinatura, usa o Claude Code e não a API', async () => {
    const fetch = fakeFetch(myMemory);
    const command = fakeCommand(() => cliOutput({ structured_output: { translation: 'natural' } }));
    const env = envSchema.parse({
      CLAUDE_LOGIN: 'subscription',
      ANTHROPIC_API_KEY: 'chave',
      CLAUDE_CLI_PATH: '/opt/claude',
      CLAUDE_CONFIG_DIR: '/home/aluno/.claude-estudo',
    });
    const adapters = createAdapters(env, fetch.fn, command.run);

    expect(await adapters.translator.translate('where')).toBe('natural');
    expect(fetch.urls).toEqual([]);
    expect(command.calls[0].command).toBe('/opt/claude');
    expect(command.calls[0].options.env.CLAUDE_CONFIG_DIR).toBe('/home/aluno/.claude-estudo');
    expect(command.calls[0].options.env).not.toHaveProperty('ANTHROPIC_API_KEY');
  });

  it('com a assinatura fora do ar, a tradução cai para o MyMemory', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const command = fakeCommand(() => cliOutput({ is_error: true, result: 'Not logged in' }));
    const adapters = createAdapters(envSchema.parse({ CLAUDE_LOGIN: 'subscription' }), fakeFetch(myMemory).fn, command.run);

    expect(await adapters.translator.translate('where')).toBe('literal');
  });
});

describe('describeAi', () => {
  it.each([
    [{}, 'IA desligada'],
    [{ ANTHROPIC_API_KEY: 'segredo' }, 'chave de API'],
    [{ CLAUDE_LOGIN: 'subscription' }, 'assinatura'],
    [{ CLAUDE_LOGIN: 'subscription', CLAUDE_CONFIG_DIR: '/home/aluno/.claude-estudo' }, '.claude-estudo'],
  ])('diz no início qual login está valendo (%o)', (vars, expected) => {
    const message = describeAi(envSchema.parse(vars));
    expect(message).toContain(expected);
    expect(message).not.toContain('segredo');
  });
});
