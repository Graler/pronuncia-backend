import { InvalidConversationError } from '../errors/conversation-errors';

export interface ChatMessage {
  readonly role: 'user' | 'assistant';
  readonly content: string;
}

const MAX_MESSAGES = 20;
const MAX_USER_LENGTH = 1000;

/** Conversa com o professor: começa e termina com uma pergunta, alternando com as respostas. */
export class Conversation {
  /** As respostas voltam no histórico, por isso o limite delas é maior que o das perguntas. */
  static readonly MAX_ASSISTANT_LENGTH = 8000;

  private constructor(readonly messages: readonly ChatMessage[]) {}

  static create(raw: readonly ChatMessage[]): Conversation {
    if (raw.length === 0) throw new InvalidConversationError('Escreva uma pergunta.');
    if (raw.length > MAX_MESSAGES) {
      throw new InvalidConversationError(`A conversa aceita no máximo ${MAX_MESSAGES} mensagens.`);
    }
    // Posições pares são perguntas e ímpares são respostas; terminar em pergunta exige quantidade ímpar.
    const alternates = raw.every((message, index) => message.role === (index % 2 === 0 ? 'user' : 'assistant'));
    if (!alternates || raw.length % 2 === 0) {
      throw new InvalidConversationError('A conversa precisa alternar perguntas e respostas e terminar em uma pergunta.');
    }

    return new Conversation(raw.map(toMessage));
  }
}

function toMessage({ role, content }: ChatMessage): ChatMessage {
  const trimmed = content.trim();
  const maxLength = role === 'user' ? MAX_USER_LENGTH : Conversation.MAX_ASSISTANT_LENGTH;
  if (trimmed === '') throw new InvalidConversationError('Escreva uma pergunta.');
  if (trimmed.length > maxLength) {
    throw new InvalidConversationError(`Cada mensagem aceita no máximo ${maxLength} caracteres.`);
  }
  return Object.freeze({ role, content: trimmed });
}
