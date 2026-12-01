import { describe, expect, it } from 'vitest';
import { Word } from '../../src/domain/value-objects/word';
import { CachingAudioProvider } from '../../src/infrastructure/cache/caching-audio-provider';
import { CachingTranslator } from '../../src/infrastructure/cache/caching-translator';
import { TtlCache } from '../../src/infrastructure/cache/ttl-cache';
import { FakeAudioProvider } from '../support/fake-audio-provider';
import { FakeTranslator } from '../support/fake-translator';

describe('TtlCache', () => {
  it('expira depois do TTL', () => {
    let now = 0;
    const cache = new TtlCache<string>({ ttlMs: 1000, maxEntries: 10, now: () => now });
    cache.set('a', 'x');
    now = 999;
    expect(cache.get('a')).toBe('x');
    now = 1000;
    expect(cache.get('a')).toBeUndefined();
  });

  it('remove a entrada mais antiga quando passa do limite', () => {
    const cache = new TtlCache<string>({ ttlMs: 1000, maxEntries: 2 });
    cache.set('a', '1');
    cache.set('b', '2');
    cache.set('c', '3');
    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBe('2');
    expect(cache.get('c')).toBe('3');
  });
});

describe('TtlCache com prazo por entrada', () => {
  it('aceita um TTL próprio na gravação', () => {
    let now = 0;
    const cache = new TtlCache<string>({ ttlMs: 1000, maxEntries: 10, now: () => now });
    cache.set('a', 'x', 10);
    now = 10;
    expect(cache.get('a')).toBeUndefined();
  });
});

describe('CachingAudioProvider', () => {
  it('não repete a busca da mesma palavra', async () => {
    const inner = new FakeAudioProvider({ where: 'https://x/where-us.mp3' });
    const provider = new CachingAudioProvider(inner, new TtlCache({ ttlMs: 1000, maxEntries: 10 }));

    expect(await provider.findAudioUrl(Word.create('where'))).toBe('https://x/where-us.mp3');
    expect(await provider.findAudioUrl(Word.create('Where'))).toBe('https://x/where-us.mp3');
    expect(inner.calls).toEqual(['where']);
  });

  it('guarda a falta de áudio por menos tempo, para tentar de novo depois', async () => {
    let now = 0;
    const inner = new FakeAudioProvider();
    const provider = new CachingAudioProvider(inner, new TtlCache({ ttlMs: 1000, maxEntries: 10, now: () => now }), {
      missTtlMs: 100,
    });
    expect(await provider.findAudioUrl(Word.create('where'))).toBeNull();
    now = 99;
    expect(await provider.findAudioUrl(Word.create('where'))).toBeNull();
    expect(inner.calls).toEqual(['where']);
    now = 100;
    await provider.findAudioUrl(Word.create('where'));
    expect(inner.calls).toEqual(['where', 'where']);
  });
});

describe('CachingTranslator', () => {
  it('não repete a tradução do mesmo texto', async () => {
    const inner = new FakeTranslator('onde');
    const translator = new CachingTranslator(inner, new TtlCache({ ttlMs: 1000, maxEntries: 10 }));
    expect(await translator.translate('where')).toBe('onde');
    expect(await translator.translate('where')).toBe('onde');
    expect(inner.calls).toEqual(['where']);
  });

  it('não guarda null, para tentar de novo depois', async () => {
    const inner = new FakeTranslator(null);
    const translator = new CachingTranslator(inner, new TtlCache({ ttlMs: 1000, maxEntries: 10 }));
    await translator.translate('where');
    await translator.translate('where');
    expect(inner.calls).toEqual(['where', 'where']);
  });
});
