export interface CheckSpeechInput {
  /** O que o aluno devia dizer. */
  text: string;
  /** O que o reconhecedor de voz ouviu. */
  heard: string;
}

export interface SpeechSyllable {
  text: string;
  stressed: boolean;
  /** O aluno errou algum som desta sílaba. */
  wrong: boolean;
}

export interface SpeechExpected {
  respelling: string;
  syllables: SpeechSyllable[];
  ipa: string;
}

export interface SpeechHeard {
  word: string;
  /** null quando a palavra ouvida não está no dicionário. */
  respelling: string | null;
  ipa: string | null;
}

export interface CheckedWord {
  word: string;
  status: 'correct' | 'mispronounced' | 'missing';
  /** null quando a palavra esperada não está no dicionário. */
  expected: SpeechExpected | null;
  heard: SpeechHeard | null;
  hints: string[];
}

export interface CheckSpeechOutput {
  text: string;
  heard: string;
  correct: number;
  total: number;
  words: CheckedWord[];
  /** Palavras ditas que não estavam no texto. */
  extra: string[];
}

export interface CoachSpeechInput {
  text: string;
  mistakes: { word: string; heard: string }[];
}

export interface CoachSpeechOutput {
  tips: { word: string; tip: string }[];
}
