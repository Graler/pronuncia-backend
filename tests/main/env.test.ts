import { homedir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { claudeLogin, envSchema } from '../../src/shared/config/env';

const parse = (vars: Record<string, string> = {}) => envSchema.parse(vars);

describe('configuração do login do Claude', () => {
  it.each([
    ['nada configurado', {}, 'off'],
    ['só a chave', { ANTHROPIC_API_KEY: 'chave' }, 'api_key'],
    ['assinatura', { CLAUDE_LOGIN: 'subscription' }, 'subscription'],
    ['assinatura mesmo com chave', { CLAUDE_LOGIN: 'subscription', ANTHROPIC_API_KEY: 'chave' }, 'subscription'],
    ['desligado mesmo com chave', { CLAUDE_LOGIN: 'off', ANTHROPIC_API_KEY: 'chave' }, 'off'],
  ])('com %s, usa %s', (_label, vars, login) => {
    expect(claudeLogin(parse(vars as Record<string, string>))).toBe(login);
  });

  it('recusa login desconhecido', () => {
    expect(() => parse({ CLAUDE_LOGIN: 'assinatura' })).toThrow(/CLAUDE_LOGIN/);
  });

  it('exige a chave quando o login é por chave', () => {
    expect(() => parse({ CLAUDE_LOGIN: 'api_key' })).toThrow(/ANTHROPIC_API_KEY/);
  });

  it('entende ~ na pasta do login', () => {
    expect(parse({ CLAUDE_CONFIG_DIR: '~/.claude-estudo' }).CLAUDE_CONFIG_DIR).toBe(
      path.join(homedir(), '.claude-estudo'),
    );
    expect(parse({ CLAUDE_CONFIG_DIR: '' }).CLAUDE_CONFIG_DIR).toBeUndefined();
  });

  it('recusa pasta de login relativa', () => {
    expect(() => parse({ CLAUDE_CONFIG_DIR: 'logins/estudo' })).toThrow(/caminho completo/);
  });

  it('por padrão, procura o claude no PATH e só atende a própria máquina', () => {
    expect(parse()).toMatchObject({ CLAUDE_CLI_PATH: 'claude', HOST: '127.0.0.1' });
  });
});
