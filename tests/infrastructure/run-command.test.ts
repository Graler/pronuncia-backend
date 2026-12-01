import { tmpdir } from 'node:os';
import { describe, expect, it } from 'vitest';
import { runCommand } from '../../src/infrastructure/ai/run-command';

const options = { input: '', cwd: tmpdir(), env: process.env, timeoutMs: 5000 };
const node = (script: string, extra: Partial<typeof options> = {}) =>
  runCommand(process.execPath, ['-e', script], { ...options, ...extra });

describe('runCommand', () => {
  it('entrega a entrada e devolve a saída', async () => {
    const result = await node('process.stdin.pipe(process.stdout)', { input: 'olá' });
    expect(result).toMatchObject({ exitCode: 0, stdout: 'olá', timedOut: false });
  });

  it('devolve o código de saída e o erro sem lançar', async () => {
    const result = await node('process.stdout.write("a"); process.stderr.write("b"); process.exit(3)');
    expect(result).toMatchObject({ exitCode: 3, stdout: 'a', stderr: 'b', timedOut: false });
  });

  it('encerra o programa que passa do prazo', async () => {
    const result = await node('setInterval(() => {}, 1000)', { timeoutMs: 200 });
    expect(result.timedOut).toBe(true);
  });

  it('lança quando o programa não existe', async () => {
    await expect(runCommand('/nao/existe', [], options)).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('não interpreta os argumentos em um shell', async () => {
    const result = await runCommand(process.execPath, ['-e', 'process.stdout.write(process.argv[1])', '$(id); *'], options);
    expect(result.stdout).toBe('$(id); *');
  });
});
