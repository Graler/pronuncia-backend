import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { PhoneticDictionary } from '../../src/application/ports/phonetic-dictionary';
import { createApp } from '../../src/main/app';
import { buildContainer } from '../../src/main/container';
import { CmuPhoneticDictionary } from '../../src/infrastructure/dictionary/cmu-phonetic-dictionary';
import { Env } from '../../src/shared/config/env';
import { FakeAudioProvider } from '../support/fake-audio-provider';
import { FakeCoach } from '../support/fake-coach';
import { FakeExplainer } from '../support/fake-explainer';
import { FakeSpellingSuggester } from '../support/fake-spelling-suggester';
import { FakeTranslator } from '../support/fake-translator';
import { FakeTutor } from '../support/fake-tutor';

const env: Env = {
  NODE_ENV: 'test',
  PORT: 3333,
  FRONTEND_ORIGIN: 'http://localhost:5173',
  MYMEMORY_EMAIL: undefined,
  ANTHROPIC_API_KEY: undefined,
  CLAUDE_MODEL: 'claude-haiku-5-5',
  CLAUDE_LOGIN: undefined,
  CLAUDE_CONFIG_DIR: undefined,
  CLAUDE_CLI_PATH: 'claude',
  HOST: '127.0.0.1',
};
const WATER_US = 'https://api.dictionaryapi.dev/media/pronunciations/en/water-us.mp3';

const dictionary = CmuPhoneticDictionary.fromText(
  ['water W AO1 T ER0', 'where W EH1 R', 'are AA1 R', 'you Y UW1'].join('\n'),
);

describe('GET /pronunciations', () => {
  let audio: FakeAudioProvider;
  let translator: FakeTranslator;
  let app: ReturnType<typeof createApp>;

  const build = (dict: PhoneticDictionary = dictionary) =>
    createApp(buildContainer(env, {
      dictionary: dict,
      spellingSuggester: new FakeSpellingSuggester({ watter: ['water'], wher: ['where'] }),
      audio,
      translator,
      explainer: new FakeExplainer(),
      tutor: new FakeTutor(),
      coach: new FakeCoach(),
    }), { frontendOrigin: env.FRONTEND_ORIGIN });

  beforeEach(() => {
    audio = new FakeAudioProvider({ water: WATER_US });
    translator = new FakeTranslator('água');
    app = build();
  });

  it('devolve a pronúncia completa de uma palavra', async () => {
    const response = await request(app).get('/pronunciations').query({ text: 'water' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      text: 'water',
      respelling: 'UÓ-rer',
      words: [
        {
          word: 'water',
          found: true,
          respelling: 'UÓ-rer',
          syllables: [
            { text: 'UÓ', stressed: true },
            { text: 'rer', stressed: false },
          ],
          ipa: 'ˈwɔtɚ',
        },
      ],
      specialSounds: [{ symbol: 'r', hint: 'r americano: ponta da língua curvada, sem tocar o céu da boca' }],
      suggestion: null,
      translation: 'água',
      audioUrl: WATER_US,
    });
  });

  it('pronuncia frase sem áudio', async () => {
    const response = await request(app).get('/pronunciations?text=where%20are%20you');
    expect(response.status).toBe(200);
    expect(response.body.respelling).toBe('UÉR ÁR IÚ');
    expect(response.body.audioUrl).toBeNull();
  });

  it.each([['/pronunciations'], ['/pronunciations?text=a&text=b']])('responde 400 invalid_request para %s', async url => {
    const response = await request(app).get(url);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('invalid_request');
  });

  it('responde 400 invalid_text com a mensagem do domínio', async () => {
    const response = await request(app).get('/pronunciations').query({ text: '2 cats' });
    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: { code: 'invalid_text', message: 'Use apenas letras sem acento, apóstrofo, hífen e pontuação simples.' },
    });
  });

  it('responde 404 word_not_found quando nenhuma palavra existe', async () => {
    const response = await request(app).get('/pronunciations').query({ text: 'Floripa' });
    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: { code: 'word_not_found', message: 'Nenhuma palavra encontrada no dicionário.', suggestion: null },
    });
  });

  it('responde 404 com a forma certa quando a palavra buscada está escrita errado', async () => {
    const response = await request(app).get('/pronunciations').query({ text: 'watter' });
    expect(response.status).toBe(404);
    expect(response.body.error).toMatchObject({ code: 'word_not_found', suggestion: 'water' });
  });

  it('responde 200 com a sugestão quando só parte do texto está errada', async () => {
    const response = await request(app).get('/pronunciations').query({ text: 'wher are you' });
    expect(response.status).toBe(200);
    expect(response.body.suggestion).toBe('where are you');
  });

  it('responde 200 com suggestion null quando o texto está certo', async () => {
    const response = await request(app).get('/pronunciations').query({ text: 'water' });
    expect(response.body.suggestion).toBeNull();
  });

  it('responde 200 com translation null quando o tradutor falha', async () => {
    translator.failing = true;
    const response = await request(app).get('/pronunciations').query({ text: 'water' });
    expect(response.status).toBe(200);
    expect(response.body.translation).toBeNull();
  });

  it('responde 500 sem vazar detalhes quando o dicionário quebra', async () => {
    app = build({ lookup: async () => { throw new Error('segredo interno'); } });
    const response = await request(app).get('/pronunciations').query({ text: 'water' });
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: { code: 'internal_error', message: 'Erro interno.' } });
  });

  it('libera CORS só para a origem do frontend', async () => {
    const allowed = await request(app).get('/pronunciations').query({ text: 'water' }).set('Origin', 'http://localhost:5173');
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');

    const other = await request(app).get('/pronunciations').query({ text: 'water' }).set('Origin', 'https://outro.com');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('responde /health', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('responde 404 not_found para rota desconhecida', async () => {
    const response = await request(app).get('/nada');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('not_found');
  });
});
