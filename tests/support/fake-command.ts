import { CommandOptions, CommandResult, CommandRunner } from '../../src/infrastructure/ai/run-command';

export interface FakeCommand {
  run: CommandRunner;
  calls: { command: string; args: string[]; options: CommandOptions }[];
  /** Valor que seguiu a opção na primeira chamada. */
  arg: (name: string) => string | undefined;
}

export function fakeCommand(respond: () => Partial<CommandResult> | Error): FakeCommand {
  const calls: FakeCommand['calls'] = [];
  return {
    calls,
    arg: name => {
      const args = calls[0]?.args ?? [];
      const index = args.indexOf(name);
      return index === -1 ? undefined : args[index + 1];
    },
    run: async (command, args, options) => {
      calls.push({ command, args, options });
      const result = respond();
      if (result instanceof Error) throw result;
      return { exitCode: 0, stdout: '', stderr: '', timedOut: false, ...result };
    },
  };
}

/** Saída de `claude -p --output-format json`. */
export const cliOutput = (fields: Record<string, unknown> = {}) => ({
  stdout: JSON.stringify({ type: 'result', is_error: false, stop_reason: 'end_turn', result: '', ...fields }),
});
