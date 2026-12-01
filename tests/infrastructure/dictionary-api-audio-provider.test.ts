import { describe, expect, it } from 'vitest';
import { Word } from '../../src/domain/value-objects/word';
import { DictionaryApiAudioProvider } from '../../src/infrastructure/audio/dictionary-api-audio-provider';
import { fakeFetch, json } from '../support/fake-fetch';

const WHERE_US = 'https://api.dictionaryapi.dev/media/pronunciations/en/where-us.mp3';

const WHERE_ENTRY = [
  { phonetics: [{ text: '/wɛə(ɹ)/', audio: '' }, { audio: 'https://x/where-uk.mp3' }] },
  { phonetics: [{ text: '/wɛəɹ/', audio: WHERE_US }] },
];

describe('DictionaryApiAudioProvider', () => {
  it('escolhe o mp3 americano e confere que o arquivo existe', async () => {
    const fetch = fakeFetch(() => json(WHERE_ENTRY));
    const provider = new DictionaryApiAudioProvider(fetch.fn);

    expect(await provider.findAudioUrl(Word.create('where'))).toBe(WHERE_US);
    expect(fetch.urls).toEqual(['https://api.dictionaryapi.dev/api/v2/entries/en/where', WHERE_US]);
    expect(fetch.inits[1]?.method).toBe('HEAD');
    // Um único prazo de 3 s cobre a busca e a conferência do arquivo.
    expect(fetch.inits[0]?.signal).toBeInstanceOf(AbortSignal);
    expect(fetch.inits[1]?.signal).toBe(fetch.inits[0]?.signal);
  });

  it('devolve null quando o mp3 indicado não existe mais (404)', async () => {
    let call = 0;
    const fetch = fakeFetch(() => (call++ === 0 ? json(WHERE_ENTRY) : new Response(null, { status: 404 })));
    expect(await new DictionaryApiAudioProvider(fetch.fn).findAudioUrl(Word.create('where'))).toBeNull();
  });

  it('codifica a palavra na URL', async () => {
    const fetch = fakeFetch(() => json([]));
    await new DictionaryApiAudioProvider(fetch.fn).findAudioUrl(Word.create("don't"));
    expect(fetch.urls[0]).toBe("https://api.dictionaryapi.dev/api/v2/entries/en/don't");
  });

  it('devolve null quando não há mp3 americano', async () => {
    const fetch = fakeFetch(() => json([{ phonetics: [{ audio: 'https://x/where-uk.mp3' }] }]));
    expect(await new DictionaryApiAudioProvider(fetch.fn).findAudioUrl(Word.create('where'))).toBeNull();
  });

  it('devolve null quando a palavra não existe no dicionário', async () => {
    const fetch = fakeFetch(() => json({ title: 'No Definitions Found' }, 404));
    expect(await new DictionaryApiAudioProvider(fetch.fn).findAudioUrl(Word.create('where'))).toBeNull();
  });

  it('devolve null quando o fetch falha', async () => {
    const fetch = fakeFetch(() => new TypeError('fetch failed'));
    expect(await new DictionaryApiAudioProvider(fetch.fn).findAudioUrl(Word.create('where'))).toBeNull();
  });

  it('devolve null quando o corpo não tem o formato esperado', async () => {
    const fetch = fakeFetch(() => json({ inesperado: true }));
    expect(await new DictionaryApiAudioProvider(fetch.fn).findAudioUrl(Word.create('where'))).toBeNull();
  });
});
