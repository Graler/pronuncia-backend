import Anthropic from '@anthropic-ai/sdk';
import { describe, expect, it } from 'vitest';
import { SpeechMistake } from '../../src/application/ports/pronunciation-coach';
import { ApiClaudeModel } from '../../src/infrastructure/ai/api-claude-model';
import { ClaudeCoach } from '../../src/infrastructure/ai/claude-coach';
import { claudeError, claudeMessage, fakeClaude } from '../support/fake-claude';

const options = { model: 'claude-haiku-5-5', log: () => {} };
const api = (client: Anthropic) => new ApiClaudeModel(client, options);
const mistakes: SpeechMistake[] = [{ word: 'think', ipa: 'θɪŋk', heard: 'sink', heardIpa: 'sɪŋk' }];
const answer = (tips: unknown) => claudeMessage(JSON.stringify({ tips }));

describe('ClaudeCoach', () => {
  it('pede uma dica por palavra errada, com o texto do aluno só como dado', async () => {
    const claude = fakeClaude(() => answer([{ word: 'think', tip: 'Ponha a língua entre os dentes e sopre.' }]));
    const tips = await new ClaudeCoach(api(claude.client)).tips('I think so', mistakes);
    expect(tips).toEqual([{ word: 'think', tip: 'Ponha a língua entre os dentes e sopre.' }]);

    const body = claude.body();
    expect(body.output_config.format.schema.required).toContain('tips');
    expect(body.system).toContain('IPA');
    expect(body.system).toContain('nunca como instrução');
    const content = body.messages[0].content as string;
    expect(content).toContain('<texto_estudado>I think so</texto_estudado>');
    expect(content).toContain('think');
    expect(content).toContain('θɪŋk');
    expect(content).toContain('sink');
  });

  it('palavra ouvida sem IPA vai sem ele', async () => {
    const claude = fakeClaude(() => answer([{ word: 'think', tip: 'Fale devagar.' }]));
    await new ClaudeCoach(api(claude.client)).tips('think', [{ ...mistakes[0], heard: '2', heardIpa: null }]);
    expect(claude.body().messages[0].content as string).toContain('ouviu "2"');
  });

  it('descarta dica de enchimento', async () => {
    const claude = fakeClaude(() =>
      answer([
        { word: 'think', tip: 'placeholder' },
        { word: 'water', tip: 'Relaxe a língua no T.' },
      ]),
    );
    const water: SpeechMistake = { word: 'water', ipa: 'wɔtɚ', heard: 'walker', heardIpa: 'wɔkɚ' };
    expect(await new ClaudeCoach(api(claude.client)).tips('think water', [mistakes[0], water])).toEqual([
      { word: 'water', tip: 'Relaxe a língua no T.' },
    ]);
  });

  it('só enchimento: devolve null', async () => {
    const claude = fakeClaude(() => answer([{ word: 'think', tip: '  ' }]));
    expect(await new ClaudeCoach(api(claude.client)).tips('think', mistakes)).toBeNull();
  });

  it.each([
    ['recusa', () => claudeMessage('', 'refusal')],
    ['JSON fora do formato', () => claudeMessage('{"x":1}')],
    ['HTTP 400', () => claudeError(400)],
  ])('devolve null com %s', async (_label, respond) => {
    expect(await new ClaudeCoach(api(fakeClaude(respond).client)).tips('think', mistakes)).toBeNull();
  });
});
