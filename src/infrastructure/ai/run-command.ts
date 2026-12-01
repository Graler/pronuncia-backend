import { execFile } from 'node:child_process';

export interface CommandOptions {
  input: string;
  cwd: string;
  env: NodeJS.ProcessEnv;
  timeoutMs: number;
}

export interface CommandResult {
  exitCode: number | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
}

/** Roda um programa sem shell. Só lança quando ele não chega a iniciar. */
export type CommandRunner = (command: string, args: string[], options: CommandOptions) => Promise<CommandResult>;

const MAX_OUTPUT_BYTES = 2 * 1024 * 1024;

export const runCommand: CommandRunner = (command, args, { input, cwd, env, timeoutMs }) =>
  new Promise((resolve, reject) => {
    const child = execFile(
      command,
      args,
      { cwd, env, timeout: timeoutMs, killSignal: 'SIGKILL', maxBuffer: MAX_OUTPUT_BYTES },
      (error, stdout, stderr) => {
        // Código em texto (ENOENT, EACCES, saída grande demais): não há resultado do programa.
        if (error && typeof error.code === 'string') return reject(error);
        const exitCode = error ? (typeof error.code === 'number' ? error.code : null) : 0;
        resolve({ exitCode, stdout, stderr, timedOut: error?.killed === true });
      },
    );
    // O programa pode sair antes de ler a entrada; o resultado já conta essa história.
    child.stdin?.on('error', () => {});
    child.stdin?.end(input);
  });
