<h1 align="center">🗣️ Pronúncia — API</h1>

<p align="center">
  Veja como se fala uma palavra ou frase em <strong>inglês americano</strong> escrita com <strong>letras do português</strong>,<br>
  para quem está aprendendo e consegue ler em voz alta sem decorar símbolos fonéticos.
</p>

<p align="center">
  <img alt="Node 22+" src="https://img.shields.io/badge/node-%3E%3D22-5FA04E?logo=nodedotjs&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white">
  <img alt="Express" src="https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white">
  <img alt="Licença MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-blue">
</p>

<p align="center">
  <img alt="Tela do app mostrando think about water com a grafia THÍNK â·BÁUT UÓ·rer" src="https://raw.githubusercontent.com/Graler/pronuncia-frontend/main/docs/screenshot.png" width="720">
</p>

```
GET /pronunciations?text=water  →  UÓ-rer   /ˈwɔtɚ/   "água"   🔊 water-us.mp3
```

Este repositório é o **backend**. A tela que consome esta API está em [Graler/pronuncia-frontend](https://github.com/Graler/pronuncia-frontend).

## O que ela faz

- **Grafia aportuguesada** com a sílaba forte em MAIÚSCULAS: `water` → `UÓ-rer`, `where are you` → `UÉR ÁR IÚ`.
- **IPA** de cada palavra, para quem quiser conferir.
- **Legenda dos sons que o português não tem** (`th`, `dh`, `h` aspirado e o `r` americano), com uma dica de como posicionar a língua.
- **Tradução**, feita pelo Claude e, se ele falhar ou estiver desligado, pelo MyMemory.
- **Áudio** em mp3 americano para palavras soltas; para frases, o frontend usa a voz do navegador.
- **Com IA ligada:** explicação detalhada (sentidos, exemplos, dicas de uso) e um chat tira-dúvidas sobre o texto buscado.
- **Treino de fala:** o frontend ouve o aluno e este servidor confere palavra por palavra, apontando a sílaba errada na grafia aportuguesada; com a IA ligada, acrescenta uma dica de como falar.

> A grafia é **determinística**: nasce de regras escritas no domínio, em cima do dicionário CMU. A IA nunca escreve a pronúncia, só traduz, explica e conversa.

## Como funciona

```mermaid
flowchart LR
    T["texto em inglês"] --> D["CMU Pronouncing Dictionary<br/>fonemas ARPAbet"]
    D --> S["sílabas e tônica"]
    S --> R["grafia em português<br/>+ IPA + sons especiais"]
    T -. em paralelo .-> TR["tradução<br/>Claude → MyMemory"]
    T -. em paralelo .-> A["áudio<br/>dictionaryapi.dev"]
    R --> J(("JSON"))
    TR --> J
    A --> J
```

Tradução e áudio são complementares: se algum falha, o campo vem `null` e o resto da resposta continua valendo.

## Arquitetura

Clean Architecture com portas e adaptadores (hexagonal). As dependências apontam sempre para dentro.

| Camada | O que tem |
|---|---|
| `src/domain` | `Phrase`, `Word`, `Phoneme`, `PhoneticTranscription`, `Syllable`, `Conversation` e as funções puras `syllabify`, `respell` e `toIpa`. **Toda regra fonética mora aqui** e nada externo é importado. |
| `src/application` | Casos de uso (`GetPronunciation`, `ExplainText`, `AskTutor`, `CheckSpeech`, `CoachSpeech`) e as portas `PhoneticDictionary`, `SpellingSuggester`, `AudioProvider`, `Translator`, `Explainer`, `Tutor` e `PronunciationCoach`. |
| `src/infrastructure` | Adaptadores: CMU (`resources/cmudict.dict`), a lista de frequência para sugerir a grafia certa (`resources/en_50k.txt`), dictionaryapi.dev, MyMemory, Claude, cache e reserva. É o único lugar que conhece `fetch`, `node:fs` e o SDK da Anthropic. |
| `src/presentation` | Express, rotas, controllers e validação com zod. |
| `src/main` | `container.ts` é o único lugar que instancia infraestrutura. |

Os testes (vitest + supertest) nunca acessam a rede: `fetch` e o SDK entram por injeção e os casos de uso usam fakes. A "lista de ouro" em `tests/domain/portuguese-respeller.test.ts` é o contrato da grafia.

## Rodando

Precisa de **Node 22 ou superior**.

```bash
git clone https://github.com/Graler/pronuncia-backend.git
cd pronuncia-backend
cp .env.example .env
npm install
npm run dev        # http://localhost:3333
```

| Comando | O que faz |
|---|---|
| `npm run dev` | servidor com recarga automática |
| `npm run test:run` | roda os testes |
| `npm run lint` | checagem de tipos |
| `npm run build` e `npm start` | compila e roda a versão de produção |

Sem configurar nada além do `.env.example`, a API já funciona: a IA fica desligada e a tradução vem do MyMemory. Para a tela, veja o [frontend](https://github.com/Graler/pronuncia-frontend).

## Ligando a IA (tradução melhor, explicação e tira-dúvidas)

No `.env`, escolha como entrar no Claude em `CLAUDE_LOGIN` e reinicie o backend. O terminal mostra qual login está valendo. O modelo padrão é o `claude-haiku-5-5` (`CLAUDE_MODEL`).

| `CLAUDE_LOGIN` | Usa | Cobrança |
|---|---|---|
| `subscription` | o [Claude Code](https://code.claude.com) instalado nesta máquina, com o login da assinatura | consome os limites da assinatura |
| `api_key` | `ANTHROPIC_API_KEY`, criada em <https://console.anthropic.com> | por uso |
| `off` | nada; a tradução vem do MyMemory | grátis |

### Trocando de conta (`subscription`)

Para trocar o login padrão da máquina (vale também para o Claude Code que você usa no terminal e no editor):

```bash
claude auth logout
claude auth login
claude auth status      # confere quem está logado
```

Para o app usar **outra conta sem mexer no seu login padrão**, faça o login em uma pasta separada:

```bash
CLAUDE_CONFIG_DIR=~/.claude-pronuncia claude auth login
```

e aponte o `.env` para ela: `CLAUDE_CONFIG_DIR=~/.claude-pronuncia`. Deixe vazio para voltar ao padrão.

### Cuidados

- Nenhuma credencial vai no repositório: o `.env` é ignorado pelo Git e o login do Claude Code fica na sua máquina. **Quem clonar usa o próprio login ou a própria chave.**
- `subscription` é para **uso pessoal**. Para abrir o app a outras pessoas, use chave de API.
- A API não tem autenticação nem limite de uso. Por isso ela só atende a própria máquina (`HOST=127.0.0.1`). **Não mude isso** com a IA ligada: qualquer pessoa na rede passaria a gastar a sua conta.
- No modo `subscription`, o Claude Code roda sem ferramentas, plugins nem configurações pessoais, em uma pasta temporária vazia, e o texto vai com a `@` escapada para que ele não anexe arquivos do computador.
- Cada resposta abre o programa do Claude Code, o que acrescenta um ou dois segundos.

## Contrato

### `GET /pronunciations?text=<palavra ou frase>`

`text`: 1 a 200 caracteres; letras sem acento, apóstrofo, hífen, espaços e `.,!?;:`.

`200`

```json
{
  "text": "where are you",
  "respelling": "UÉR ÁR IÚ",
  "words": [
    { "word": "where", "found": true, "respelling": "UÉR",
      "syllables": [{ "text": "UÉR", "stressed": true }], "ipa": "wɛr" },
    { "word": "Floripa", "found": false }
  ],
  "specialSounds": [
    { "symbol": "r", "hint": "r americano: ponta da língua curvada, sem tocar o céu da boca" }
  ],
  "suggestion": null,
  "translation": "onde você está",
  "audioUrl": null
}
```

- Sílaba tônica em MAIÚSCULAS; sílabas separadas por `-`, palavras por espaço.
- Palavra fora do dicionário vem com `found: false` e aparece como foi digitada.
- `suggestion` é o texto com as palavras escritas errado trocadas pelas certas (`wher are you` → `where are you`), ou `null` quando não há o que sugerir. O dicionário só sugere para palavras que não estão no CMU, escolhendo pela lista de frequência em `resources/en_50k.txt`, e não sugere para nome próprio no meio da frase. A tela só mostra; quem decide buscar a forma certa é o usuário.
- `translation` vem do Claude e, quando ele falha ou está desligado, do MyMemory. É `null` quando os dois falham.
- `audioUrl` só vem para palavra solta que tenha mp3 americano; para frases, use a voz do navegador.

Erros: `{ "error": { "code": "...", "message": "..." } }`; o `word_not_found` traz também `suggestion` (a forma certa ou `null`).

| status | code | quando |
|---|---|---|
| 400 | `invalid_request` | `text` ausente ou repetido |
| 400 | `invalid_text` | texto vazio, longo demais ou com caracteres não aceitos |
| 404 | `word_not_found` | nenhuma palavra do texto está no dicionário |

### `GET /explanations?text=<palavra ou frase>`

`text` segue as mesmas regras de `/pronunciations`.

`200`

```json
{
  "translation": "boa sorte",
  "literalTranslation": "quebre uma perna",
  "isExpression": true,
  "meanings": [
    { "partOfSpeech": "expressão", "meaning": "desejar sorte antes de uma apresentação",
      "example": "Break a leg tonight!", "exampleTranslation": "Boa sorte hoje à noite!" }
  ],
  "usageNotes": ["É informal."],
  "relatedExpressions": ["good luck (boa sorte)"],
  "correction": null
}
```

`literalTranslation` pode ser `null`; as listas podem vir vazias. `correction` é a frase inteira corrigida quando o Claude acha erro de ortografia, gramática ou de uso (`he go to school` → `He goes to school`); é `null` quando o texto está certo, e também quando a correção só mudaria maiúscula, espaço ou ponto final.

### `POST /tutor/messages`

```json
{
  "text": "break a leg",
  "messages": [{ "role": "user", "content": "Posso usar no trabalho?" }]
}
```

`200`: `{ "reply": "..." }` (texto simples).

O servidor não guarda a conversa: mande o histórico a cada pergunta. São até 20 mensagens alternando `user` e `assistant`, começando e terminando em `user`; perguntas com até 1000 caracteres e respostas com até 8000.

### Erros das rotas da IA

| status | code | quando |
|---|---|---|
| 400 | `invalid_request` | parâmetro ausente ou JSON inválido |
| 400 | `invalid_text` | mesmo critério de `/pronunciations` |
| 400 | `invalid_conversation` | conversa fora das regras acima |
| 413 | `payload_too_large` | corpo acima de 256 kB |
| 503 | `ai_unavailable` | IA desligada, ou não respondeu (o motivo aparece no terminal do backend); vale para `/speech-tips` |

### `POST /speech-checks`

Confere o que o reconhecedor de voz do navegador ouviu com o texto que o aluno devia dizer.

```json
{ "text": "think about water", "heard": "sink about uh" }
```

`200`

```json
{
  "text": "think about water",
  "heard": "sink about uh",
  "correct": 1,
  "total": 3,
  "words": [
    { "word": "think", "status": "mispronounced",
      "expected": { "respelling": "THÍNK", "syllables": [{ "text": "THÍNK", "stressed": true, "wrong": true }], "ipa": "θɪŋk" },
      "heard": { "word": "sink", "respelling": "SÍNK", "ipa": "sɪŋk" },
      "hints": ["\"th\": língua entre os dentes, sopro sem voz"] },
    { "word": "about", "status": "correct", "expected": { "...": "..." }, "heard": null, "hints": [] }
  ],
  "extra": []
}
```

- `status`: `correct`, `mispronounced` (a fala virou outra palavra) ou `missing` (não foi dita). Palavras diferentes com os mesmos sons (`their` / `there`) contam como `correct`.
- `expected` é `null` quando a palavra não está no dicionário; `heard.respelling` e `heard.ipa` são `null` quando a palavra ouvida não está (ou não é palavra, como um dígito). Nesse caso todas as sílabas vêm com `wrong: true`.
- `wrong` marca as sílabas em que algum som saiu diferente; `hints` são dicas das regras (som especial trocado, sílaba forte em outra posição).
- `extra`: palavras ditas que não estavam no texto.
- `text` segue as regras de `/pronunciations`; `heard` aceita até 400 caracteres e não pode ficar vazio (`400 invalid_text`, "Não ouvi nada.").

### `POST /speech-tips`

Uma dica do Claude, em pt-BR, para cada palavra que saiu errada.

```json
{ "text": "think about water", "mistakes": [{ "word": "think", "heard": "sink" }] }
```

`200`: `{ "tips": [{ "word": "think", "tip": "Ponha a ponta da língua entre os dentes e sopre." }] }`

São de 1 a 20 erros, e cada `word` precisa estar no `text`. O servidor recalcula o IPA; a dica usa só o IPA, nunca a grafia aportuguesada. Sem IA, responde `503 ai_unavailable` e a tela segue só com as dicas de `hints`.

### `GET /health` → `{ "status": "ok" }`

## Grafia

Cada som usa a letra portuguesa mais próxima. Sons que o português não tem ficam marcados e explicados em `specialSounds`: `th`, `dh` (th com voz), `h` (aspirado) e `r` (r americano). O *flap* americano (t/d entre vogais, como em *water*) vira `r`, igual ao "r" de "caro".

## Créditos

- Fonética: [CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict), com licença BSD em `resources/CMUDICT-LICENSE`.
- Sugestão de grafia: lista de frequência do [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (legendas do OpenSubtitles), CC-BY-SA-4.0, em `resources/FREQUENCYWORDS-LICENSE`.
- Áudio: [Free Dictionary API](https://dictionaryapi.dev/).
- Tradução, explicação e tira-dúvidas: [Claude](https://www.anthropic.com/), com o [MyMemory](https://mymemory.translated.net/) de reserva na tradução.

## Licença

[MIT](LICENSE). O dicionário CMU e a lista de frequência mantêm as licenças próprias deles.
