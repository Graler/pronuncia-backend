import { AudioProvider } from '../../application/ports/audio-provider';
import { Word } from '../../domain/value-objects/word';

export interface DictionaryApiOptions {
  baseUrl?: string;
  timeoutMs?: number;
}

interface DictionaryEntry {
  phonetics?: { audio?: unknown }[];
}

const AMERICAN_AUDIO_SUFFIX = '-us.mp3';

/** Busca o mp3 americano no Free Dictionary API (dictionaryapi.dev). Nunca lança: falha vira null. */
export class DictionaryApiAudioProvider implements AudioProvider {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor(
    private readonly fetchFn: typeof fetch,
    options: DictionaryApiOptions = {},
  ) {
    this.baseUrl = options.baseUrl ?? 'https://api.dictionaryapi.dev/api/v2/entries/en';
    this.timeoutMs = options.timeoutMs ?? 3000;
  }

  async findAudioUrl(word: Word): Promise<string | null> {
    // Um único prazo cobre a busca e a conferência do arquivo.
    const signal = AbortSignal.timeout(this.timeoutMs);
    try {
      const response = await this.fetchFn(`${this.baseUrl}/${encodeURIComponent(word.value)}`, { signal });
      if (!response.ok) return null;
      const entries: unknown = await response.json();
      if (!Array.isArray(entries)) return null;

      const audios = (entries as DictionaryEntry[]).flatMap(entry => entry.phonetics ?? []).map(phonetic => phonetic.audio);
      const american = audios.find((audio): audio is string => typeof audio === 'string' && audio.endsWith(AMERICAN_AUDIO_SUFFIX));
      if (!american) return null;

      // O dicionário ainda lista URLs de mp3 que já não existem (404); só devolve o que toca.
      const head = await this.fetchFn(american, { method: 'HEAD', signal });
      return head.ok ? american : null;
    } catch {
      return null;
    }
  }
}
