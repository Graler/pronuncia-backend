export interface SpeechMistake {
  /** A palavra que devia sair, em minúsculas. */
  word: string;
  ipa: string | null;
  /** O que o reconhecedor ouviu no lugar. */
  heard: string;
  heardIpa: string | null;
}

export interface SpeechTip {
  word: string;
  tip: string;
}

export interface PronunciationCoach {
  /** Uma dica em pt-BR de como acertar cada palavra, ou null quando não conseguiu responder. */
  tips(text: string, mistakes: SpeechMistake[]): Promise<SpeechTip[] | null>;
}
