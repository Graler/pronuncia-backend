import { Tutor } from '../../application/ports/tutor';
import { Conversation } from '../../domain/value-objects/conversation';
import { ClaudeModel } from './claude-model';

const systemPrompt = (text: string) => `Você é um professor de inglês americano tirando dúvidas de um brasileiro.
O aluno acabou de pesquisar este texto em inglês:

<texto_estudado>${text}</texto_estudado>

- Responda em português do Brasil, direto ao ponto, em geral com menos de 200 palavras.
- Quando ajudar, dê exemplos em inglês seguidos da tradução.
- A tela mostra texto puro: não use Markdown. Nenhum asterisco, nem para destacar palavras (cite-as entre aspas), nem # ou tabelas. Para listar, use uma linha por item.
- Nunca invente pronúncia escrita com letras do português: o aplicativo já mostra isso. Se precisar falar de pronúncia, use o IPA.
- O assunto é o aprendizado de inglês; se pedirem outra coisa, diga isso e volte ao assunto.
- Se não tiver certeza de algo, diga.`;

const LIMITS = { effort: 'medium', maxTokens: 4000, timeoutMs: 20_000, maxRetries: 1 } as const;

/** Chat tira-dúvidas pelo Claude. Nunca lança: falha vira null. */
export class ClaudeTutor implements Tutor {
  constructor(private readonly claude: ClaudeModel) {}

  reply(text: string, conversation: Conversation): Promise<string | null> {
    return this.claude.text({ ...LIMITS, system: systemPrompt(text), messages: conversation.messages });
  }
}
