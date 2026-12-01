import { describe, expect, it } from 'vitest';
import { MyMemoryTranslator } from '../../src/infrastructure/translation/mymemory-translator';
import { fakeFetch, json } from '../support/fake-fetch';

const ok = (translatedText: string) =>
  json({ responseData: { translatedText, match: 0.99 }, quotaFinished: false, responseStatus: 200 });

describe('MyMemoryTranslator', () => {
  it('devolve a tradução e monta a URL com o par en|pt-BR', async () => {
    const fetch = fakeFetch(() => ok('Onde você está?'));
    expect(await new MyMemoryTranslator(fetch.fn).translate('where are you')).toBe('Onde você está?');

    const url = new URL(fetch.urls[0]);
    expect(url.origin + url.pathname).toBe('https://api.mymemory.translated.net/get');
    expect(url.searchParams.get('q')).toBe('where are you');
    expect(url.searchParams.get('langpair')).toBe('en|pt-BR');
    expect(url.searchParams.has('de')).toBe(false);
    expect(fetch.inits[0]?.signal).toBeInstanceOf(AbortSignal);
  });

  it('envia o e-mail só quando configurado', async () => {
    const fetch = fakeFetch(() => ok('onde'));
    await new MyMemoryTranslator(fetch.fn, { email: 'eu@exemplo.com' }).translate('where');
    expect(new URL(fetch.urls[0]).searchParams.get('de')).toBe('eu@exemplo.com');
  });

  it('devolve null quando a cota acabou', async () => {
    const fetch = fakeFetch(() =>
      json({ responseData: { translatedText: 'onde' }, quotaFinished: true, responseStatus: 200 }),
    );
    expect(await new MyMemoryTranslator(fetch.fn).translate('where')).toBeNull();
  });

  it('não devolve o aviso do MyMemory como se fosse tradução', async () => {
    const fetch = fakeFetch(() => ok('MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY.'));
    expect(await new MyMemoryTranslator(fetch.fn).translate('where')).toBeNull();
  });

  it.each([
    ['responseStatus de erro em string', () => json({ responseData: { translatedText: 'x' }, responseStatus: '403' })],
    ['HTTP 500', () => json({}, 500)],
    ['fetch lançando erro', () => new TypeError('fetch failed')],
    ['tradução vazia', () => ok('  ')],
  ])('devolve null com %s', async (_label, respond) => {
    expect(await new MyMemoryTranslator(fakeFetch(respond).fn).translate('where')).toBeNull();
  });
});
