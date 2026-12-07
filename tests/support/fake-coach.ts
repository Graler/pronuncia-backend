import { PronunciationCoach, SpeechMistake, SpeechTip } from '../../src/application/ports/pronunciation-coach';

export class FakeCoach implements PronunciationCoach {
  readonly calls: { text: string; mistakes: SpeechMistake[] }[] = [];

  /** Sem resultado fixo, devolve uma dica por erro recebido. */
  constructor(public result: SpeechTip[] | null | 'echo' = 'echo') {}

  async tips(text: string, mistakes: SpeechMistake[]): Promise<SpeechTip[] | null> {
    this.calls.push({ text, mistakes });
    return this.result === 'echo' ? mistakes.map(mistake => ({ word: mistake.word, tip: `Dica para ${mistake.word}.` })) : this.result;
  }
}
