import Anthropic from '@anthropic-ai/sdk';
import { FakeFetch, fakeFetch, json } from './fake-fetch';

/** Cliente real do SDK sobre um fetch falso: nenhum teste sai para a rede. */
export function fakeClaude(respond: () => Response | Error): { client: Anthropic; fetch: FakeFetch; body: () => any } {
  const fetch = fakeFetch(respond);
  const client = new Anthropic({
    apiKey: 'chave-de-teste',
    authToken: null,
    baseURL: 'https://api.anthropic.com',
    fetch: fetch.fn,
  });
  return { client, fetch, body: () => JSON.parse(String(fetch.inits[0]?.body)) };
}

export const claudeMessage = (text: string, stopReason = 'end_turn') =>
  json({
    id: 'msg_1',
    type: 'message',
    role: 'assistant',
    model: 'claude-haiku-5-5',
    content: [
      { type: 'thinking', thinking: '', signature: 'x' },
      { type: 'text', text },
    ],
    stop_reason: stopReason,
    stop_sequence: null,
    usage: { input_tokens: 10, output_tokens: 10 },
  });

export const claudeError = (status: number) =>
  new Response(JSON.stringify({ type: 'error', error: { type: 'api_error', message: 'falhou' } }), {
    status,
    headers: { 'Content-Type': 'application/json', 'retry-after-ms': '0' },
  });
