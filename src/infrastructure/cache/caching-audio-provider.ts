import { AudioProvider } from '../../application/ports/audio-provider';
import { Word } from '../../domain/value-objects/word';
import { TtlCache } from './ttl-cache';

export interface CachingAudioOptions {
  /** Por quanto tempo lembrar que uma palavra não tem mp3 (mais curto, para o serviço poder voltar). */
  missTtlMs?: number;
}

const DEFAULT_MISS_TTL_MS = 10 * 60 * 1000;

/** Decorator: guarda as URLs encontradas e, por menos tempo, a falta delas. */
export class CachingAudioProvider implements AudioProvider {
  private readonly missTtlMs: number;

  constructor(
    private readonly inner: AudioProvider,
    private readonly cache: TtlCache<string | null>,
    options: CachingAudioOptions = {},
  ) {
    this.missTtlMs = options.missTtlMs ?? DEFAULT_MISS_TTL_MS;
  }

  async findAudioUrl(word: Word): Promise<string | null> {
    const cached = this.cache.get(word.value);
    if (cached !== undefined) return cached;
    const url = await this.inner.findAudioUrl(word);
    if (url === null) this.cache.set(word.value, null, this.missTtlMs);
    else this.cache.set(word.value, url);
    return url;
  }
}
