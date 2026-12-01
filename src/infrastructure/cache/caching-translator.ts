import { Translator } from '../../application/ports/translator';
import { TtlCache } from './ttl-cache';

/** Decorator: guarda as traduções obtidas; null não é guardado, para o serviço poder voltar. */
export class CachingTranslator implements Translator {
  constructor(
    private readonly inner: Translator,
    private readonly cache: TtlCache<string>,
  ) {}

  async translate(text: string): Promise<string | null> {
    const cached = this.cache.get(text);
    if (cached !== undefined) return cached;
    const translation = await this.inner.translate(text);
    if (translation !== null) this.cache.set(text, translation);
    return translation;
  }
}
