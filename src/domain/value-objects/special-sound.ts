export type SpecialSoundSymbol = 'th' | 'dh' | 'h' | 'r';

/** Som do inglês que não existe em português: aparece marcado na grafia e explicado na legenda. */
export interface SpecialSound {
  symbol: SpecialSoundSymbol;
  hint: string;
}

export const SPECIAL_SOUNDS: Readonly<Record<SpecialSoundSymbol, SpecialSound>> = {
  th: { symbol: 'th', hint: 'língua entre os dentes, sopro sem voz' },
  dh: { symbol: 'dh', hint: 'como o th, mas com voz' },
  h: { symbol: 'h', hint: 'ar saindo da garganta; não é o "rr"' },
  r: { symbol: 'r', hint: 'r americano: ponta da língua curvada, sem tocar o céu da boca' },
};
