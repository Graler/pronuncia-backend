import { z } from 'zod/v4';
import { ChatMessage } from '../../domain/value-objects/conversation';

export interface ClaudeRequest {
  system: string;
  messages: readonly ChatMessage[];
  effort: 'low' | 'medium';
  maxTokens: number;
  timeoutMs: number;
  maxRetries: number;
}

export interface ClaudeModelOptions {
  model: string;
  /** Recebe o motivo de cada falha, sem o texto do usuário. */
  log?: (message: string) => void;
}

/**
 * Uma chamada ao Claude, seja qual for o login. Nunca lança: erro, recusa, resposta
 * cortada ou fora do formato viram null, com o motivo registrado.
 */
export interface ClaudeModel {
  text(request: ClaudeRequest): Promise<string | null>;
  structured<S extends z.ZodType>(request: ClaudeRequest, schema: S): Promise<z.infer<S> | null>;
}
