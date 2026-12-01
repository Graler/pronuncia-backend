import { DomainError } from './domain-error';

export class InvalidConversationError extends DomainError {
  readonly code = 'invalid_conversation';
}
