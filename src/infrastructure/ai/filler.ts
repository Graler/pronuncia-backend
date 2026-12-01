const FILLER = /\bplaceholder\b/i;

/** Valor que cumpre o formato mas não responde nada: em branco ou "placeholder" que não veio do texto. */
export function isFiller(value: string, source: string): boolean {
  return value.trim() === '' || (FILLER.test(value) && !FILLER.test(source));
}
