import { readFileSync } from 'node:fs';
import { SpellingSuggester } from '../../application/ports/spelling-suggester';
import { Word } from '../../domain/value-objects/word';

const MAX_SUGGESTIONS = 5;
// Só palavras que o Word aceita; a lista de legendas traz acentos, números e ruído.
const USABLE_WORD = /^[a-z']+$/;
const HAS_LETTER = /[a-z]/;

interface Entry {
  word: string;
  /** Posição na lista: quanto menor, mais frequente. */
  rank: number;
}

interface Candidate extends Entry {
  distance: number;
  omission: boolean;
  sameInitial: boolean;
}

/** Sugere a grafia certa pela distância de edição; no empate, vêm primeiro letra a menos ou a mais, mesma inicial e maior frequência. */
export class FrequencySpellingSuggester implements SpellingSuggester {
  private constructor(private readonly entries: readonly Entry[]) {}

  static fromFile(path: string): FrequencySpellingSuggester {
    return FrequencySpellingSuggester.fromText(readFileSync(path, 'utf8'));
  }

  /** Cada linha é `palavra contagem`, da mais frequente para a menos. */
  static fromText(text: string): FrequencySpellingSuggester {
    const entries: Entry[] = [];
    text.split('\n').forEach((line, rank) => {
      const word = line.split(' ')[0].trim();
      if (USABLE_WORD.test(word) && HAS_LETTER.test(word)) entries.push({ word, rank });
    });
    return new FrequencySpellingSuggester(entries);
  }

  async suggest(word: Word): Promise<string[]> {
    const typed = word.value;
    const maxDistance = typed.length <= 4 ? 1 : 2;

    const found: Candidate[] = [];
    for (const entry of this.entries) {
      if (Math.abs(entry.word.length - typed.length) > maxDistance) continue;
      const distance = editDistance(typed, entry.word);
      if (distance === 0 || distance > maxDistance) continue;
      found.push({
        ...entry,
        distance,
        // Digitando, é mais comum esquecer, repetir ou sobrar uma letra do que trocar uma por outra.
        omission: isSubsequence(typed, entry.word) || isSubsequence(entry.word, typed),
        sameInitial: entry.word[0] === typed[0],
      });
    }

    return found
      .sort(
        (a, b) =>
          a.distance - b.distance ||
          Number(b.omission) - Number(a.omission) ||
          Number(b.sameInitial) - Number(a.sameInitial) ||
          a.rank - b.rank,
      )
      .slice(0, MAX_SUGGESTIONS)
      .map(entry => entry.word);
  }
}

/** Distância de Damerau-Levenshtein (OSA): inserir, apagar, trocar uma letra ou trocar duas vizinhas custa 1. */
function editDistance(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const d: number[][] = Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

/** As letras de `small`, na ordem, aparecem em `big` (watter contém water; hello contém helo). */
function isSubsequence(small: string, big: string): boolean {
  let next = 0;
  for (const letter of big) {
    if (letter === small[next]) next++;
  }
  return next === small.length;
}
