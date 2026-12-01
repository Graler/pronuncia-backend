export interface FakeFetch {
  fn: typeof fetch;
  urls: string[];
  inits: (RequestInit | undefined)[];
}

/** fetch falso: devolve a resposta configurada ou lança o erro, registrando as URLs pedidas. */
export function fakeFetch(respond: () => Response | Error): FakeFetch {
  const urls: string[] = [];
  const inits: (RequestInit | undefined)[] = [];
  const fn = (async (input: string | URL | Request, init?: RequestInit) => {
    urls.push(String(input));
    inits.push(init);
    const result = respond();
    if (result instanceof Error) throw result;
    return result;
  }) as typeof fetch;
  return { fn, urls, inits };
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
