import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/main/app';
import { buildContainer } from '../../src/main/container';
import { envSchema } from '../../src/shared/config/env';
import { FakeAudioProvider } from '../support/fake-audio-provider';
import { FakeCoach } from '../support/fake-coach';
import { breakALeg, FakeExplainer } from '../support/fake-explainer';
import { FakePhoneticDictionary } from '../support/fake-phonetic-dictionary';
import { FakeSpellingSuggester } from '../support/fake-spelling-suggester';
import { FakeTranslator } from '../support/fake-translator';
import { FakeTutor } from '../support/fake-tutor';

const env = envSchema.parse({ NODE_ENV: 'test' });
const question = { role: 'user', content: 'Quando uso isso?' };

describe('rotas da IA', () => {
  let explainer: FakeExplainer;
  let tutor: FakeTutor;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    explainer = new FakeExplainer();
    tutor = new FakeTutor('Antes de um show.');
    const adapters = {
      dictionary: new FakePhoneticDictionary({}),
      spellingSuggester: new FakeSpellingSuggester(),
      audio: new FakeAudioProvider({}),
      translator: new FakeTranslator(),
      explainer,
      tutor,
      coach: new FakeCoach(),
    };
    app = createApp(buildContainer(env, adapters), { frontendOrigin: env.FRONTEND_ORIGIN });
  });

  describe('GET /explanations', () => {
    it('devolve a explicação', async () => {
      const response = await request(app).get('/explanations').query({ text: 'break a leg' });
      expect(response.status).toBe(200);
      expect(response.body).toEqual(breakALeg);
    });

    it.each([
      ['sem o parâmetro', {}, 'invalid_request'],
      ['com texto inválido', { text: 'água' }, 'invalid_text'],
    ])('responde 400 %s', async (_label, query, code) => {
      const response = await request(app).get('/explanations').query(query);
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe(code);
    });

    it('responde 503 quando a IA está indisponível', async () => {
      explainer.result = null;
      const response = await request(app).get('/explanations').query({ text: 'run' });
      expect(response.status).toBe(503);
      expect(response.body.error).toEqual({
        code: 'ai_unavailable',
        message: 'A inteligência artificial está indisponível no momento.',
      });
    });
  });

  describe('POST /tutor/messages', () => {
    const ask = (body: object) => request(app).post('/tutor/messages').send(body);

    it('devolve a resposta do professor', async () => {
      const response = await ask({ text: 'break a leg', messages: [question] });
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ reply: 'Antes de um show.' });
      expect(tutor.calls[0].conversation.messages).toEqual([question]);
    });

    it('aceita um histórico longo', async () => {
      const long = { role: 'assistant', content: 'é'.repeat(8000) };
      const messages = [...Array.from({ length: 9 }, () => [question, long]).flat(), question];
      expect((await ask({ text: 'run', messages })).status).toBe(200);
    });

    it.each([
      ['sem corpo', {}, 'invalid_request'],
      ['com papel desconhecido', { text: 'run', messages: [{ role: 'system', content: 'x' }] }, 'invalid_request'],
      ['sem mensagens', { text: 'run', messages: [] }, 'invalid_conversation'],
      ['com texto inválido', { text: '123', messages: [question] }, 'invalid_text'],
    ])('responde 400 %s', async (_label, body, code) => {
      const response = await ask(body);
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe(code);
      expect(tutor.calls).toEqual([]);
    });

    it('responde 400 com JSON quebrado', async () => {
      const response = await request(app).post('/tutor/messages').type('json').send('{"text":');
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('invalid_request');
    });

    it('responde 413 com corpo grande demais', async () => {
      const response = await ask({ text: 'run', messages: [{ role: 'user', content: 'a'.repeat(300_000) }] });
      expect(response.status).toBe(413);
      expect(response.body.error.code).toBe('payload_too_large');
    });

    it('responde 503 quando a IA está indisponível', async () => {
      tutor.result = null;
      const response = await ask({ text: 'run', messages: [question] });
      expect(response.status).toBe(503);
      expect(response.body.error.code).toBe('ai_unavailable');
    });

    it('libera o POST do frontend no CORS', async () => {
      const response = await request(app)
        .options('/tutor/messages')
        .set('Origin', env.FRONTEND_ORIGIN)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'content-type');
      expect(response.headers['access-control-allow-origin']).toBe(env.FRONTEND_ORIGIN);
      expect(response.headers['access-control-allow-methods']).toContain('POST');
    });
  });
});
