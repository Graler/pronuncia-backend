import { describe, expect, it } from 'vitest';
import { AiUnavailableError } from '../../src/application/errors/ai-unavailable-error';
import { AskTutorUseCase } from '../../src/application/use-cases/ask-tutor';
import { InvalidConversationError } from '../../src/domain/errors/conversation-errors';
import { InvalidTextError } from '../../src/domain/errors/pronunciation-errors';
import { FakeTutor } from '../support/fake-tutor';

const messages = [{ role: 'user' as const, content: 'Quando uso isso?' }];

describe('AskTutorUseCase', () => {
  it('manda o texto buscado e a conversa para o professor', async () => {
    const tutor = new FakeTutor('Antes de um show.');
    const output = await new AskTutorUseCase(tutor).execute({ text: ' break a leg ', messages });
    expect(output).toEqual({ reply: 'Antes de um show.' });
    expect(tutor.calls[0].text).toBe('break a leg');
    expect(tutor.calls[0].conversation.messages).toEqual(messages);
  });

  it('corta a resposta no tamanho que a conversa aceita de volta', async () => {
    const output = await new AskTutorUseCase(new FakeTutor('a'.repeat(9000))).execute({ text: 'run', messages });
    expect(output.reply).toHaveLength(8000);
  });

  it.each([
    ['texto inválido', { text: '', messages }, InvalidTextError],
    ['conversa inválida', { text: 'run', messages: [] }, InvalidConversationError],
  ])('não chama a IA com %s', async (_label, input, error) => {
    const tutor = new FakeTutor();
    await expect(new AskTutorUseCase(tutor).execute(input)).rejects.toThrow(error);
    expect(tutor.calls).toEqual([]);
  });

  it('avisa quando a IA não está disponível', async () => {
    await expect(new AskTutorUseCase(new FakeTutor(null)).execute({ text: 'run', messages })).rejects.toThrow(
      AiUnavailableError,
    );
  });
});
