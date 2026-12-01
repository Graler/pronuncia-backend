import { ChatMessage, Conversation } from '../../domain/value-objects/conversation';
import { Phrase } from '../../domain/value-objects/phrase';
import { AiUnavailableError } from '../errors/ai-unavailable-error';
import { Tutor } from '../ports/tutor';

export interface AskTutorInput {
  text: string;
  messages: readonly ChatMessage[];
}

export class AskTutorUseCase {
  constructor(private readonly tutor: Tutor) {}

  async execute(input: AskTutorInput): Promise<{ reply: string }> {
    const phrase = Phrase.create(input.text);
    const conversation = Conversation.create(input.messages);
    const reply = await this.tutor.reply(phrase.text, conversation);
    if (!reply) throw new AiUnavailableError();
    // A resposta volta no histórico da próxima pergunta: precisa caber na conversa.
    return { reply: reply.slice(0, Conversation.MAX_ASSISTANT_LENGTH) };
  }
}
