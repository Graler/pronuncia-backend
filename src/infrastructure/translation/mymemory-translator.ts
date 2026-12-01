import { Translator } from '../../application/ports/translator';

export interface MyMemoryOptions {
  baseUrl?: string;
  timeoutMs?: number;
  /** E-mail opcional que aumenta a cota diária do MyMemory. */
  email?: string;
}

interface MyMemoryResponse {
  responseData?: { translatedText?: unknown };
  responseStatus?: unknown;
  quotaFinished?: unknown;
}

// Sem cota, o MyMemory responde 200 com o aviso no lugar da tradução.
const QUOTA_WARNING = 'MYMEMORY WARNING';

/** Tradução en → pt-BR pelo MyMemory. Nunca lança: falha vira null. */
export class MyMemoryTranslator implements Translator {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly email?: string;

  constructor(
    private readonly fetchFn: typeof fetch,
    options: MyMemoryOptions = {},
  ) {
    this.baseUrl = options.baseUrl ?? 'https://api.mymemory.translated.net/get';
    this.timeoutMs = options.timeoutMs ?? 3000;
    this.email = options.email;
  }

  async translate(text: string): Promise<string | null> {
    const params = new URLSearchParams({ q: text, langpair: 'en|pt-BR' });
    if (this.email) params.set('de', this.email);

    try {
      const response = await this.fetchFn(`${this.baseUrl}?${params}`, { signal: AbortSignal.timeout(this.timeoutMs) });
      if (!response.ok) return null;
      const body = (await response.json()) as MyMemoryResponse;
      if (Number(body.responseStatus) !== 200 || body.quotaFinished === true) return null;

      const translated = body.responseData?.translatedText;
      if (typeof translated !== 'string') return null;
      const trimmed = translated.trim();
      if (trimmed === '' || trimmed.toUpperCase().startsWith(QUOTA_WARNING)) return null;
      return trimmed;
    } catch {
      return null;
    }
  }
}
