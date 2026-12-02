import { SpellingSuggester } from '../../src/application/ports/spelling-suggester';
import { Word } from '../../src/domain/value-objects/word';

/** Sugestões prontas: palavra em minúsculas → candidatos. */
export class FakeSpellingSuggester implements SpellingSuggester {
  failing = false;
  readonly calls: string[] = [];

  constructor(private readonly entries: Record<string, string[]> = {}) {}

  async suggest(word: Word): Promise<string[]> {
    this.calls.push(word.value);
    if (this.failing) throw new Error('sugestor quebrado');
    return this.entries[word.value] ?? [];
  }
}
