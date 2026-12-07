import { Phoneme } from '../value-objects/phoneme';
import { Syllable } from '../value-objects/syllable';

export interface PhonemeDiff {
  /** Índices dos fonemas esperados que foram trocados ou omitidos. */
  readonly wrong: ReadonlySet<number>;
  /** Posições (0..n) dos fonemas esperados antes das quais o aluno disse um fonema a mais. */
  readonly inserted: readonly number[];
  /** Mesmos fonemas, na mesma ordem (a tônica não conta). */
  readonly identical: boolean;
}

/** Distância de edição entre os fonemas esperados e os ouvidos, comparando só o símbolo ARPAbet. */
export function diffPhonemes(expected: readonly Phoneme[], heard: readonly Phoneme[]): PhonemeDiff {
  const n = expected.length;
  const m = heard.length;
  // cost[i][j]: custo de levar expected[i..] a heard[j..].
  const cost = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n; i >= 0; i--) {
    for (let j = m; j >= 0; j--) {
      if (i === n) cost[i][j] = m - j;
      else if (j === m) cost[i][j] = n - i;
      else {
        const same = expected[i].symbol === heard[j].symbol;
        cost[i][j] = Math.min(cost[i + 1][j + 1] + (same ? 0 : 1), cost[i + 1][j] + 1, cost[i][j + 1] + 1);
      }
    }
  }

  const wrong = new Set<number>();
  const inserted: number[] = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m) {
      const same = expected[i].symbol === heard[j].symbol;
      if (cost[i][j] === cost[i + 1][j + 1] + (same ? 0 : 1)) {
        if (!same) wrong.add(i);
        i++;
        j++;
        continue;
      }
    }
    if (i < n && cost[i][j] === cost[i + 1][j] + 1) {
      wrong.add(i++);
    } else {
      inserted.push(i);
      j++;
    }
  }
  return { wrong, inserted, identical: wrong.size === 0 && inserted.length === 0 };
}

/** Para cada sílaba, se algum dos seus fonemas saiu errado (ou se o aluno enfiou um som nela). */
export function wrongSyllables(syllables: readonly Syllable[], diff: PhonemeDiff): boolean[] {
  const flags = syllables.map(() => false);
  const syllableOf: number[] = syllables.flatMap((syllable, index) => syllable.phonemes.map(() => index));
  const mark = (phonemeIndex: number) => {
    const syllable = syllableOf[Math.min(phonemeIndex, syllableOf.length - 1)];
    if (syllable !== undefined) flags[syllable] = true;
  };
  diff.wrong.forEach(mark);
  diff.inserted.forEach(mark);
  return flags;
}
