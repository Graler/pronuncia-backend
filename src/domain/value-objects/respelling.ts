import { SpecialSound } from './special-sound';

export interface RespelledSyllable {
  text: string;
  stressed: boolean;
}

/** Pronúncia escrita com letras do português: "UÓ-rer". */
export interface Respelling {
  text: string;
  syllables: RespelledSyllable[];
  specialSounds: SpecialSound[];
}
