import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/main/app';
import { buildContainer } from '../../src/main/container';
import { envSchema } from '../../src/shared/config/env';
import { FakeAudioProvider } from '../support/fake-audio-provider';
import { FakeCoach } from '../support/fake-coach';
import { FakeExplainer } from '../support/fake-explainer';
import { FakePhoneticDictionary } from '../support/fake-phonetic-dictionary';
import { FakeSpellingSuggester } from '../support/fake-spelling-suggester';
import { FakeTranslator } from '../support/fake-translator';
import { FakeTutor } from '../support/fake-tutor';

const env = envSchema.parse({ NODE_ENV: 'test' });

describe('rotas da fala', () => {
  let coach: FakeCoach;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    coach = new FakeCoach();
    const adapters = {
      dictionary: new FakePhoneticDictionary({ think: 'TH IH1 NG K', sink: 'S IH1 NG K', about: 'AH0 B AW1 T' }),
      spellingSuggester: new FakeSpellingSuggester(),
      audio: new FakeAudioProvider({}),
      translator: new FakeTranslator(),
      explainer: new FakeExplainer(),
      tutor: new FakeTutor(),
      coach,
    };
    app = createApp(buildContainer(env, adapters), { frontendOrigin: env.FRONTEND_ORIGIN });
  });

  describe('POST /speech-checks', () => {
    it('devolve o placar e o que errou em cada palavra', async () => {
      const response = await request(app).post('/speech-checks').send({ text: 'think about', heard: 'sink about' });
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        text: 'think about',
        heard: 'sink about',
        correct: 1,
        total: 2,
        words: [
          {
            word: 'think',
            status: 'mispronounced',
            expected: { respelling: 'THÍNK', syllables: [{ text: 'THÍNK', stressed: true, wrong: true }], ipa: 'θɪŋk' },
            heard: { word: 'sink', respelling: 'SÍNK', ipa: 'sɪŋk' },
            hints: ['"th": língua entre os dentes, sopro sem voz'],
          },
          {
            word: 'about',
            status: 'correct',
            expected: {
              respelling: 'â-BÁUT',
              syllables: [
                { text: 'â', stressed: false, wrong: false },
                { text: 'BÁUT', stressed: true, wrong: false },
              ],
              ipa: 'əˈbaʊt',
            },
            heard: null,
            hints: [],
          },
        ],
        extra: [],
      });
    });

    it.each([
      ['sem o corpo', undefined, 'invalid_request'],
      ['sem o que foi ouvido', { text: 'think' }, 'invalid_request'],
      ['sem ter ouvido nada', { text: 'think', heard: '  ' }, 'invalid_text'],
      ['com texto inválido', { text: 'água', heard: 'water' }, 'invalid_text'],
    ])('responde 400 %s', async (_label, body, code) => {
      const response = await request(app).post('/speech-checks').send(body);
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe(code);
    });
  });

  describe('POST /speech-tips', () => {
    const body = { text: 'think about', mistakes: [{ word: 'think', heard: 'sink' }] };

    it('devolve uma dica por palavra errada', async () => {
      const response = await request(app).post('/speech-tips').send(body);
      expect(response.status).toBe(200);
      expect(response.body).toEqual({ tips: [{ word: 'think', tip: 'Dica para think.' }] });
    });

    it('responde 503 quando a IA está indisponível', async () => {
      coach.result = null;
      const response = await request(app).post('/speech-tips').send(body);
      expect(response.status).toBe(503);
      expect(response.body.error.code).toBe('ai_unavailable');
    });

    it.each([
      ['sem erros', { text: 'think', mistakes: [] }, 'invalid_text'],
      ['sem o campo mistakes', { text: 'think' }, 'invalid_request'],
      ['com palavra que não está no texto', { text: 'think', mistakes: [{ word: 'water', heard: 'x' }] }, 'invalid_text'],
    ])('responde 400 %s', async (_label, payload, code) => {
      const response = await request(app).post('/speech-tips').send(payload);
      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe(code);
    });
  });
});
