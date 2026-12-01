import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod/v4';
import { ClaudeModel, ClaudeModelOptions, ClaudeRequest } from './claude-model';

/** Claude pela Messages API, com chave: cobrado por uso. */
export class ApiClaudeModel implements ClaudeModel {
  constructor(
    private readonly client: Anthropic,
    private readonly options: ClaudeModelOptions,
  ) {}

  text(request: ClaudeRequest): Promise<string | null> {
    return this.ask(
      () => this.client.messages.create(this.params(request), requestOptions(request)),
      message =>
        message.content
          .flatMap(block => (block.type === 'text' ? [block.text] : []))
          .join('')
          .trim() || null,
    );
  }

  structured<S extends z.ZodType>(request: ClaudeRequest, schema: S): Promise<z.infer<S> | null> {
    const params = this.params(request);
    return this.ask(
      () =>
        this.client.messages.parse(
          { ...params, output_config: { ...params.output_config, format: zodOutputFormat(schema) } },
          requestOptions(request),
        ),
      message => (message.parsed_output as z.infer<S> | null) ?? null,
    );
  }

  private params({ system, messages, effort, maxTokens }: ClaudeRequest) {
    return {
      model: this.options.model,
      max_tokens: maxTokens,
      system,
      messages: messages.map(({ role, content }) => ({ role, content })),
      output_config: { effort },
    };
  }

  private async ask<M extends { stop_reason: string | null }, T>(
    send: () => Promise<M>,
    read: (message: M) => T | null,
  ): Promise<T | null> {
    const log = this.options.log ?? console.warn;
    try {
      const message = await send();
      const complete = message.stop_reason !== 'refusal' && message.stop_reason !== 'max_tokens';
      const result = complete ? read(message) : null;
      if (result === null) log(`Claude sem resposta utilizável (stop_reason: ${message.stop_reason}).`);
      return result;
    } catch (error) {
      log(`Falha ao chamar o Claude: ${describe(error)}`);
      return null;
    }
  }
}

function requestOptions({ timeoutMs, maxRetries }: ClaudeRequest) {
  return { timeout: timeoutMs, maxRetries };
}

// Erro da API traz o motivo (chave, crédito, modelo). Os demais, como um erro de formato,
// podem citar a resposta: deles sai só o tipo.
function describe(error: unknown): string {
  if (error instanceof Anthropic.APIError) return `${error.constructor.name}: ${error.message}`;
  return error instanceof Error ? error.constructor.name : 'erro desconhecido';
}
