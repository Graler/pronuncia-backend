import { DomainError } from './domain-error';

export class InvalidTextError extends DomainError {
  readonly code = 'invalid_text';
}

export class WordNotFoundError extends DomainError {
  readonly code = 'word_not_found';

  constructor(
    /** Forma certa do texto buscado, quando o dicionário a conhece. */
    readonly suggestion: string | null = null,
  ) {
    super('Nenhuma palavra encontrada no dicionário.');
  }
}
