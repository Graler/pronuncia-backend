import { Tutor } from '../../src/application/ports/tutor';
import { Conversation } from '../../src/domain/value-objects/conversation';

export class FakeTutor implements Tutor {
  readonly calls: { text: string; conversation: Conversation }[] = [];

  constructor(public result: string | null = 'Use antes de uma apresentação.') {}

  async reply(text: string, conversation: Conversation): Promise<string | null> {
    this.calls.push({ text, conversation });
    return this.result;
  }
}
