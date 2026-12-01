import { Explanation } from '../../application/dto/explanation';
import { Explainer } from '../../application/ports/explainer';
import { TtlCache } from './ttl-cache';

/** Decorator: guarda as explicações obtidas (cada uma custa uma chamada à IA); null não é guardado. */
export class CachingExplainer implements Explainer {
  constructor(
    private readonly inner: Explainer,
    private readonly cache: TtlCache<Explanation>,
  ) {}

  async explain(text: string): Promise<Explanation | null> {
    const cached = this.cache.get(text);
    if (cached !== undefined) return cached;
    const explanation = await this.inner.explain(text);
    if (explanation !== null) this.cache.set(text, explanation);
    return explanation;
  }
}
