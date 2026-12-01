import { Translator } from '../../src/application/ports/translator';

export class FakeTranslator implements Translator {
  failing = false;
  readonly calls: string[] = [];

  constructor(public result: string | null = null) {}

  async translate(text: string): Promise<string | null> {
    this.calls.push(text);
    if (this.failing) throw new Error('tradutor fora do ar');
    return this.result;
  }
}
