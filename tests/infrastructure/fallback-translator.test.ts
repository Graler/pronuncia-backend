import { describe, expect, it } from 'vitest';
import { FallbackTranslator } from '../../src/infrastructure/translation/fallback-translator';
import { FakeTranslator } from '../support/fake-translator';

describe('FallbackTranslator', () => {
  it('usa o primeiro tradutor quando ele responde', async () => {
    const secondary = new FakeTranslator('literal');
    expect(await new FallbackTranslator(new FakeTranslator('natural'), secondary).translate('x')).toBe('natural');
    expect(secondary.calls).toEqual([]);
  });

  it('usa o segundo quando o primeiro devolve null', async () => {
    const translator = new FallbackTranslator(new FakeTranslator(null), new FakeTranslator('literal'));
    expect(await translator.translate('x')).toBe('literal');
  });

  it('devolve null quando os dois falham', async () => {
    const translator = new FallbackTranslator(new FakeTranslator(null), new FakeTranslator(null));
    expect(await translator.translate('x')).toBeNull();
  });
});
