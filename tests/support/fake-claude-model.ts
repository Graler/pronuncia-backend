import { z } from 'zod/v4';
import { ClaudeModel, ClaudeRequest } from '../../src/infrastructure/ai/claude-model';

/** Modelo falso: entrega as respostas na ordem; acabando, repete a última. */
export class FakeClaudeModel implements ClaudeModel {
  readonly calls: ClaudeRequest[] = [];

  constructor(private readonly answers: unknown[]) {}

  async text(request: ClaudeRequest): Promise<string | null> {
    return this.next(request) as string | null;
  }

  async structured<S extends z.ZodType>(request: ClaudeRequest, _schema: S): Promise<z.infer<S> | null> {
    return this.next(request) as z.infer<S> | null;
  }

  private next(request: ClaudeRequest): unknown {
    this.calls.push(request);
    return this.answers[Math.min(this.calls.length, this.answers.length) - 1];
  }
}
