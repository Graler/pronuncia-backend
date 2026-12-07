# API de pronúncia

API HTTP (Express + TypeScript) que recebe uma palavra ou frase em inglês e devolve a pronúncia americana escrita com letras do português (`water` → `UÓ-rer`), IPA, legenda de sons especiais, tradução e o mp3 americano. Com IA (Claude), também explica o texto e tira dúvidas em um chat. Contrato em [README.md](README.md); design em `../docs/superpowers/specs/2026-11-19-pronuncia-design.md`, `2026-11-30-tradutor-ia-design.md` e `2026-12-07-treino-de-fala-design.md`.

## Comandos

- `npm run dev` — servidor com recarga (porta 3333)
- `npm run test:run` — testes (vitest)
- `npm run lint` — checagem de tipos

## Arquitetura

Clean Architecture + hexagonal. Siga as skills `applying-clean-architecture`, `modeling-domain-with-ddd` e `applying-solid-principles` em qualquer mudança.

- `src/domain` — `Conversation`, `Phrase`, `Word`, `Phoneme`, `PhoneticTranscription`, `Syllable`, `Transcript` (o que o aluno falou) e as funções puras `syllabify`, `respell` (regras da grafia portuguesa), `toIpa`, `alignWords`, `diffPhonemes` e `speechHints` (treino de fala). **Toda regra fonética mora aqui**; não importa nada externo.
- `src/application` — `GetPronunciationUseCase`, `ExplainTextUseCase`, `AskTutorUseCase`, `CheckSpeechUseCase`, `CoachSpeechUseCase`, o `WordPronouncer` (acha a pronúncia de uma palavra; a busca e a conferência da fala o dividem) e as portas `PhoneticDictionary`, `SpellingSuggester`, `AudioProvider`, `Translator`, `Explainer`, `Tutor` e `PronunciationCoach`.
- `src/infrastructure` — CMU (`resources/cmudict.dict`), `FrequencySpellingSuggester` (`resources/en_50k.txt`, CC-BY-SA-4.0), dictionaryapi.dev, MyMemory, os adaptadores do Claude (`ai/`) e os decorators de cache e de reserva. Único lugar que conhece `fetch`, `node:fs` e o SDK da Anthropic (o `main` só o instancia).
- `src/presentation` — Express e zod.
- `src/main/container.ts` — único lugar com `new` de infraestrutura.
- `src/shared/config/env.ts` — único lugar que lê `process.env`.

## Convenções

- Código e nomes em inglês; mensagens da API, descrições de teste e documentação em pt-BR.
- Erro de transporte → `400 invalid_request` (zod). Regra de domínio → `DomainError` com `code` estável; o status sai de `STATUS_BY_CODE` em `presentation/middlewares/error-handler.ts` (`invalid_text` 400, `word_not_found` 404, `invalid_conversation` 400, `ai_unavailable` 503).
- A lista de ouro em `tests/domain/portuguese-respeller.test.ts` é o contrato da grafia: mudança de regra começa por ela.
- Tradução e áudio são complementares: os adaptadores nunca lançam (falha vira `null`) e o caso de uso ainda se protege com `.catch`.
- Nenhum teste acessa a rede: `fetch` entra por injeção (`tests/support/fake-fetch.ts`; para o SDK, `fake-claude.ts`) e os casos de uso usam os fakes de `tests/support`.
- IA: os adaptadores nunca lançam (`askClaude` transforma falha, recusa e resposta cortada em `null`) e registram o motivo sem o texto do usuário. Com o login `off`, o container usa os adaptadores indisponíveis.
- Login em `CLAUDE_LOGIN`: `ApiClaudeModel` (chave) e `CliClaudeModel` (`claude -p`, assinatura) implementam `ClaudeModel`; prompts e schemas ficam uma vez só, em `claude-translator/explainer/tutor`.
- `CliClaudeModel` recebe texto do usuário: não retire as flags de isolamento (`ISOLATION`) nem o escape da `@` (sem ele a CLI anexa arquivos locais, mesmo sem ferramentas). Os testes nunca rodam o `claude` de verdade.
- O servidor atende só `127.0.0.1` por padrão (`HOST`).
- Saída estruturada garante o formato, não o conteúdo: pela CLI o modelo já devolveu "placeholder". `isFiller` recusa isso; a explicação tenta mais uma vez.
- A IA nunca escreve a grafia aportuguesada: ela é determinística e do domínio.
- Modelo em `CLAUDE_MODEL` (padrão `claude-haiku-5-5`). Não envie `temperature`, `top_p`, `top_k` nem prefill: o modelo recusa.
- Schemas de saída estruturada usam `zod/v4` (exigência do helper do SDK); os de entrada seguem no `zod` 3.
- vitest fica na versão 3 e vite na 6: as versões seguintes exigem Node 22.12+, e o Node desta máquina é 22.2.
- TypeScript 7 não carrega `@types` automaticamente: `tsconfig.json` declara `"types": ["node"]`.
- Sugestão de grafia (`suggestion`): o `SpellingSuggester` só age em palavra ausente do CMU, e o caso de uso só aceita candidato que o dicionário sabe pronunciar. Inicial maiúscula fora do começo da frase é nome próprio e não recebe sugestão. A falha do sugestor nunca derruba a pronúncia. O 404 `word_not_found` leva `suggestion` no corpo (tratado em `error-handler.ts`).
- Correção pela IA (`correction` na explicação): igual ao texto, ignorando maiúscula, espaços e pontuação final, vira `null`; correção de enchimento (`isFiller`) conta como explicação incompleta.
- Treino de fala (`POST /speech-checks`, `/speech-tips`): o reconhecedor devolve palavras, não fonemas, então o erro só aparece quando a fala vira **outra palavra**; o servidor compara os fonemas do CMU das duas e marca as sílabas da grafia aportuguesada. Palavras com os mesmos fonemas contam como certas. A dica do Claude (`ClaudeCoach`) usa só IPA, e o servidor recalcula o IPA em vez de confiar no cliente; a palavra do erro precisa estar no texto estudado.
