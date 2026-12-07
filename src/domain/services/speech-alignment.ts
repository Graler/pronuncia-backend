export type AlignedStep =
  | { kind: 'match'; expected: number; heard: number }
  | { kind: 'substitution'; expected: number; heard: number }
  | { kind: 'missing'; expected: number }
  | { kind: 'extra'; heard: number };

/**
 * Alinha as palavras esperadas com as ouvidas (chaves já normalizadas). As iguais formam a maior
 * subsequência comum; entre duas iguais, as sobras pareiam por posição (substituição) e o resto
 * vira faltando ou sobra.
 */
export function alignWords(expected: readonly string[], heard: readonly string[]): AlignedStep[] {
  // common[i][j]: tamanho da subsequência comum de expected[i..] e heard[j..].
  const common = Array.from({ length: expected.length + 1 }, () => new Array<number>(heard.length + 1).fill(0));
  for (let i = expected.length - 1; i >= 0; i--) {
    for (let j = heard.length - 1; j >= 0; j--) {
      common[i][j] =
        expected[i] === heard[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1]);
    }
  }

  const steps: AlignedStep[] = [];
  let i = 0;
  let j = 0;
  while (i < expected.length || j < heard.length) {
    if (i < expected.length && j < heard.length && expected[i] === heard[j]) {
      steps.push({ kind: 'match', expected: i++, heard: j++ });
      continue;
    }
    // Trecho entre duas palavras iguais: anda até a próxima igual (ou até o fim).
    let nextI = i;
    let nextJ = j;
    while (nextI < expected.length || nextJ < heard.length) {
      if (nextI < expected.length && nextJ < heard.length && expected[nextI] === heard[nextJ]) break;
      if (nextJ >= heard.length || (nextI < expected.length && common[nextI + 1][nextJ] >= common[nextI][nextJ + 1])) {
        nextI++;
      } else {
        nextJ++;
      }
    }
    const paired = Math.min(nextI - i, nextJ - j);
    for (let k = 0; k < paired; k++) steps.push({ kind: 'substitution', expected: i + k, heard: j + k });
    for (let k = paired; k < nextI - i; k++) steps.push({ kind: 'missing', expected: i + k });
    for (let k = paired; k < nextJ - j; k++) steps.push({ kind: 'extra', heard: j + k });
    i = nextI;
    j = nextJ;
  }
  return steps;
}
