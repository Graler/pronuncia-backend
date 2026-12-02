import { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { DomainError } from '../../domain/errors/domain-error';
import { WordNotFoundError } from '../../domain/errors/pronunciation-errors';

const STATUS_BY_CODE: Record<string, number> = {
  invalid_text: 400,
  word_not_found: 404,
  invalid_conversation: 400,
  ai_unavailable: 503,
};

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'invalid_request',
        message: error.issues[0]?.message ?? 'Requisição inválida.',
      },
    });
    return;
  }
  if (error instanceof WordNotFoundError) {
    res.status(404).json({ error: { code: error.code, message: error.message, suggestion: error.suggestion } });
    return;
  }
  if (error instanceof DomainError) {
    res.status(STATUS_BY_CODE[error.code] ?? 422).json({ error: { code: error.code, message: error.message } });
    return;
  }

  // Erros do express.json: corpo grande demais ou JSON quebrado.
  if (error?.type === 'entity.too.large') {
    res.status(413).json({ error: { code: 'payload_too_large', message: 'A conversa ficou grande demais.' } });
    return;
  }
  if (error?.type === 'entity.parse.failed') {
    res.status(400).json({ error: { code: 'invalid_request', message: 'JSON inválido.' } });
    return;
  }

  console.error('Erro inesperado:', error);
  res.status(500).json({ error: { code: 'internal_error', message: 'Erro interno.' } });
};
