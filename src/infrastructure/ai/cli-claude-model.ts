import { z } from 'zod/v4';
import { ClaudeModel, ClaudeModelOptions, ClaudeRequest } from './claude-model';
import { CommandRunner } from './run-command';

export interface CliClaudeModelOptions extends ClaudeModelOptions {
  /** Executável do Claude Code. */
  command: string;
  env: NodeJS.ProcessEnv;
  /** Pasta vazia onde a CLI roda. */
  cwd: string;
}

// A CLI leva alguns instantes para abrir, além do tempo da resposta.
const STARTUP_MS = 5000;

// Só gerar texto: nada de ferramentas, MCP, plugins, hooks, CLAUDE.md, configurações pessoais ou histórico.
const ISOLATION = [
  '--tools',
  '',
  '--safe-mode',
  '--strict-mcp-config',
  '--disable-slash-commands',
  '--no-session-persistence',
  '--permission-mode',
  'dontAsk',
  '--setting-sources',
  '',
];

interface CliResult {
  is_error?: boolean;
  result?: unknown;
  stop_reason?: string | null;
  structured_output?: unknown;
}

/**
 * Claude pelo Claude Code (`claude -p`), usando o login da assinatura.
 * Para uso pessoal: consome os limites da conta que estiver logada.
 */
export class CliClaudeModel implements ClaudeModel {
  constructor(
    private readonly run: CommandRunner,
    private readonly options: CliClaudeModelOptions,
  ) {}

  async text(request: ClaudeRequest): Promise<string | null> {
    const output = await this.ask(request, transcript(request), []);
    if (!output) return null;
    const text = typeof output.result === 'string' ? output.result.trim() : '';
    if (text !== '') return text;
    this.log('Claude Code respondeu sem texto.');
    return null;
  }

  async structured<S extends z.ZodType>(request: ClaudeRequest, schema: S): Promise<z.infer<S> | null> {
    // O validador da CLI não aceita a declaração de versão do JSON Schema.
    const { $schema: _version, ...jsonSchema } = z.toJSONSchema(schema);
    const [first, ...rest] = request.messages;
    const input = rest.length === 0 ? first.content : transcript(request);

    const output = await this.ask(request, input, ['--json-schema', JSON.stringify(jsonSchema)]);
    if (!output) return null;
    const parsed = schema.safeParse(output.structured_output);
    if (parsed.success) return parsed.data as z.infer<S>;
    this.log('Claude Code respondeu fora do formato pedido.');
    return null;
  }

  private async ask(request: ClaudeRequest, input: string, extraArgs: string[]): Promise<CliResult | null> {
    const args = [
      '-p',
      '--output-format',
      'json',
      '--model',
      this.options.model,
      '--effort',
      request.effort,
      '--system-prompt',
      request.system,
      ...ISOLATION,
      ...extraArgs,
    ];

    try {
      const { stdout, exitCode, timedOut } = await this.run(this.options.command, args, {
        input: withoutMentions(input),
        cwd: this.options.cwd,
        env: this.options.env,
        timeoutMs: request.timeoutMs + STARTUP_MS,
      });
      if (timedOut) return this.fail('Claude Code passou do prazo de resposta.');

      const output = parseOutput(stdout);
      if (!output) return this.fail(`Claude Code saiu sem resposta (código ${exitCode}).`);
      // Em erro, o result é a mensagem da própria CLI (sem login, limite atingido, modelo inválido).
      if (output.is_error) return this.fail(`Claude Code: ${String(output.result)}`);
      if (output.stop_reason === 'refusal' || output.stop_reason === 'max_tokens') {
        return this.fail(`Claude sem resposta utilizável (stop_reason: ${output.stop_reason}).`);
      }
      return output;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return this.fail(`Claude Code não encontrado em "${this.options.command}"; ajuste CLAUDE_CLI_PATH.`);
      }
      return this.fail(`Falha ao rodar o Claude Code (${(error as NodeJS.ErrnoException).code ?? 'erro desconhecido'}).`);
    }
  }

  private fail(reason: string): null {
    this.log(reason);
    return null;
  }

  private log(message: string): void {
    (this.options.log ?? console.warn)(message);
  }
}

/** A CLI recebe um texto só; a conversa vai em JSON, que também impede a entrada de começar como um comando. */
function transcript({ messages }: ClaudeRequest): string {
  const conversation = messages.map(({ role, content }) => ({ role, content }));
  return `Responda à última mensagem do aluno nesta conversa (JSON):\n${JSON.stringify(conversation)}`;
}

/**
 * O Claude Code anexa o conteúdo de arquivos citados como @caminho, mesmo sem ferramentas.
 * A arroba vai escapada: o modelo a entende, e a CLI não a reconhece.
 */
function withoutMentions(input: string): string {
  return input.replaceAll('@', '\\u0040');
}

function parseOutput(stdout: string): CliResult | null {
  try {
    const parsed: unknown = JSON.parse(stdout.trim());
    return typeof parsed === 'object' && parsed !== null ? (parsed as CliResult) : null;
  } catch {
    return null;
  }
}

/**
 * Ambiente da CLI: sem chaves de API (que passariam na frente da assinatura) nem variáveis
 * de uma sessão do Claude Code. Com uma pasta de login escolhida, vale só o login dela.
 */
export function claudeCliEnv(base: NodeJS.ProcessEnv, configDir?: string): NodeJS.ProcessEnv {
  const kept = Object.entries(base).filter(([name]) => {
    if (name === 'CLAUDE_CODE_OAUTH_TOKEN') return !configDir;
    return !name.startsWith('ANTHROPIC_') && !name.startsWith('CLAUDE');
  });
  return { ...Object.fromEntries(kept), ...(configDir ? { CLAUDE_CONFIG_DIR: configDir } : {}) };
}
