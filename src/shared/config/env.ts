import 'dotenv/config';
import { homedir } from 'node:os';
import path from 'node:path';
import { z } from 'zod';

const optionalString = z.preprocess(value => (value === '' ? undefined : value), z.string().optional());

// O dotenv não expande "~", e uma pasta relativa mudaria conforme de onde o servidor é iniciado.
const loginDir = optionalString
  .transform(value => value?.replace(/^~(?=$|\/)/, homedir()))
  .refine(value => value === undefined || path.isAbsolute(value), 'Use o caminho completo (ou começando com ~).');

const variables = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3333),
  FRONTEND_ORIGIN: z.string().url().default('http://localhost:5173'),
  // Aumenta a cota diária do MyMemory; fica vazio por padrão para nenhum e-mail sair daqui.
  MYMEMORY_EMAIL: optionalString.pipe(z.string().email().optional()),
  // Por padrão só a própria máquina acessa: a API não tem autenticação e usa o seu login do Claude.
  HOST: optionalString.pipe(z.string().default('127.0.0.1')),
  // Como entrar no Claude. Sem valor: api_key se houver chave; senão, off.
  CLAUDE_LOGIN: optionalString.pipe(z.enum(['subscription', 'api_key', 'off']).optional()),
  ANTHROPIC_API_KEY: optionalString,
  CLAUDE_MODEL: optionalString.pipe(z.string().default('claude-haiku-5-5')),
  // Só para o login por assinatura: outra pasta de login do Claude Code e o caminho do programa.
  CLAUDE_CONFIG_DIR: loginDir,
  CLAUDE_CLI_PATH: optionalString.pipe(z.string().default('claude')),
});

export const envSchema = variables.superRefine((env, context) => {
  if (env.CLAUDE_LOGIN === 'api_key' && !env.ANTHROPIC_API_KEY) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['ANTHROPIC_API_KEY'],
      message: 'ANTHROPIC_API_KEY é obrigatória com CLAUDE_LOGIN=api_key.',
    });
  }
});
export type Env = z.infer<typeof envSchema>;

export type ClaudeLogin = 'subscription' | 'api_key' | 'off';

export function claudeLogin(env: Env): ClaudeLogin {
  return env.CLAUDE_LOGIN ?? (env.ANTHROPIC_API_KEY ? 'api_key' : 'off');
}

/** Cópia do ambiente do processo, para programas que o servidor executa. */
export function systemEnv(): NodeJS.ProcessEnv {
  return { ...process.env };
}

export function loadEnv(): Env {
  const result = envSchema.safeParse(process.env);
  if (!result.success) throw new Error(
      `Configuração inválida: ${result.error.issues.map(issue => `${issue.path.join('.')} (${issue.message})`).join(', ')}`,
    );
  return result.data;
}
