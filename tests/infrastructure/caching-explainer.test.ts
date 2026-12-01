import { describe, expect, it } from 'vitest';
import { Explanation } from '../../src/application/dto/explanation';
import { CachingExplainer } from '../../src/infrastructure/cache/caching-explainer';
import { TtlCache } from '../../src/infrastructure/cache/ttl-cache';
import { breakALeg, FakeExplainer } from '../support/fake-explainer';

const cache = () => new TtlCache<Explanation>({ ttlMs: 1000, maxEntries: 10 });

describe('CachingExplainer', () => {
  it('pergunta uma vez só para o mesmo texto', async () => {
    const inner = new FakeExplainer();
    const explainer = new CachingExplainer(inner, cache());
    await explainer.explain('break a leg');
    expect(await explainer.explain('break a leg')).toEqual(breakALeg);
    expect(inner.calls).toHaveLength(1);
  });

  it('não guarda falhas', async () => {
    const inner = new FakeExplainer(null);
    const explainer = new CachingExplainer(inner, cache());
    expect(await explainer.explain('run')).toBeNull();
    inner.result = breakALeg;
    expect(await explainer.explain('run')).toEqual(breakALeg);
  });
});
