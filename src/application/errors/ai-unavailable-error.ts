import { DomainError } from '../../domain/errors/domain-error';

/** A IA não respondeu: sem chave configurada, fora do ar ou resposta inutilizável. */
export class AiUnavailableError extends DomainError {
  readonly code = 'ai_unavailable';

  constructor() {
    super('A inteligência artificial está indisponível no momento.');
  }
}
