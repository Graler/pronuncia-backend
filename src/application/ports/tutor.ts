import { Conversation } from '../../domain/value-objects/conversation';

export interface Tutor {
  /** Resposta em pt-BR à última pergunta sobre o texto estudado, ou null quando não conseguiu responder. */
  reply(text: string, conversation: Conversation): Promise<string | null>;
}
