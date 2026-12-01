import { describe, expect, it } from 'vitest';
import { InvalidConversationError } from '../../src/domain/errors/conversation-errors';
import { ChatMessage, Conversation } from '../../src/domain/value-objects/conversation';

const user = (content: string): ChatMessage => ({ role: 'user', content });
const assistant = (content: string): ChatMessage => ({ role: 'assistant', content });
const alternating = (count: number) =>
  Array.from({ length: count }, (_, index) => (index % 2 === 0 ? user('pergunta') : assistant('resposta')));

describe('Conversation', () => {
  it('aceita uma pergunta e tira os espaços das pontas', () => {
    expect(Conversation.create([user('  quando uso isso?  ')]).messages).toEqual([user('quando uso isso?')]);
  });

  it('aceita perguntas e respostas alternadas, terminando em pergunta', () => {
    const messages = [user('o que é?'), assistant('é isto'), user('e no passado?')];
    expect(Conversation.create(messages).messages).toEqual(messages);
  });

  it('aceita até 19 mensagens', () => {
    expect(Conversation.create(alternating(19)).messages).toHaveLength(19);
  });

  it('aceita resposta longa do professor, de até 8000 caracteres', () => {
    expect(() => Conversation.create([user('a'), assistant('b'.repeat(8000)), user('c')])).not.toThrow();
  });

  it.each([
    ['vazia', []],
    ['começando pela resposta', [assistant('oi'), user('oi')]],
    ['terminando na resposta', [user('oi'), assistant('oi')]],
    ['com duas perguntas seguidas', [user('oi'), user('oi'), user('oi')]],
    ['com mais de 20 mensagens', alternating(21)],
    ['com mensagem em branco', [user('   ')]],
    ['com pergunta de mais de 1000 caracteres', [user('a'.repeat(1001))]],
    ['com resposta de mais de 8000 caracteres', [user('a'), assistant('b'.repeat(8001)), user('c')]],
  ])('rejeita conversa %s', (_label, messages) => {
    expect(() => Conversation.create(messages)).toThrow(InvalidConversationError);
  });

  it('não muda quando a lista original muda', () => {
    const messages = [user('oi')];
    const conversation = Conversation.create(messages);
    messages.push(assistant('x'));
    expect(conversation.messages).toHaveLength(1);
  });
});
