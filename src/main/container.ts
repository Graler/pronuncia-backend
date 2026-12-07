import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import Anthropic from '@anthropic-ai/sdk';
import { Explanation } from '../application/dto/explanation';
import { AudioProvider } from '../application/ports/audio-provider';
import { Explainer } from '../application/ports/explainer';
import { PhoneticDictionary } from '../application/ports/phonetic-dictionary';
import { PronunciationCoach } from '../application/ports/pronunciation-coach';
import { SpellingSuggester } from '../application/ports/spelling-suggester';
import { Translator } from '../application/ports/translator';
import { Tutor } from '../application/ports/tutor';
import { AskTutorUseCase } from '../application/use-cases/ask-tutor';
import { CheckSpeechUseCase } from '../application/use-cases/check-speech';
import { CoachSpeechUseCase } from '../application/use-cases/coach-speech';
import { ExplainTextUseCase } from '../application/use-cases/explain-text';
import { GetPronunciationUseCase } from '../application/use-cases/get-pronunciation';
import { ApiClaudeModel } from '../infrastructure/ai/api-claude-model';
import { ClaudeCoach } from '../infrastructure/ai/claude-coach';
import { ClaudeExplainer } from '../infrastructure/ai/claude-explainer';
import { ClaudeModel } from '../infrastructure/ai/claude-model';
import { ClaudeTranslator } from '../infrastructure/ai/claude-translator';
import { ClaudeTutor } from '../infrastructure/ai/claude-tutor';
import { claudeCliEnv, CliClaudeModel } from '../infrastructure/ai/cli-claude-model';
import { CommandRunner, runCommand } from '../infrastructure/ai/run-command';
import { UnavailableCoach, UnavailableExplainer, UnavailableTutor } from '../infrastructure/ai/unavailable-ai';
import { DictionaryApiAudioProvider } from '../infrastructure/audio/dictionary-api-audio-provider';
import { CachingAudioProvider } from '../infrastructure/cache/caching-audio-provider';
import { CachingExplainer } from '../infrastructure/cache/caching-explainer';
import { CachingTranslator } from '../infrastructure/cache/caching-translator';
import { TtlCache } from '../infrastructure/cache/ttl-cache';
import { CmuPhoneticDictionary } from '../infrastructure/dictionary/cmu-phonetic-dictionary';
import { FrequencySpellingSuggester } from '../infrastructure/dictionary/frequency-spelling-suggester';
import { FallbackTranslator } from '../infrastructure/translation/fallback-translator';
import { MyMemoryTranslator } from '../infrastructure/translation/mymemory-translator';
import { GetExplanationController } from '../presentation/controllers/get-explanation-controller';
import { GetPronunciationController } from '../presentation/controllers/get-pronunciation-controller';
import { PostSpeechCheckController } from '../presentation/controllers/post-speech-check-controller';
import { PostSpeechTipsController } from '../presentation/controllers/post-speech-tips-controller';
import { PostTutorMessageController } from '../presentation/controllers/post-tutor-message-controller';
import { claudeLogin, Env, systemEnv } from '../shared/config/env';
import { AppDependencies } from './app';

const DAY_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 1000;
// Vale para src/main (tsx) e dist/main (build): os dois ficam dois níveis abaixo da raiz.
const CMUDICT_PATH = path.resolve(__dirname, '../../resources/cmudict.dict');
const FREQUENCY_PATH = path.resolve(__dirname, '../../resources/en_50k.txt');

export interface Adapters {
  dictionary: PhoneticDictionary;
  spellingSuggester: SpellingSuggester;
  audio: AudioProvider;
  translator: Translator;
  explainer: Explainer;
  tutor: Tutor;
  coach: PronunciationCoach;
}

function createClaudeModel(env: Env, fetchFn: typeof fetch, run: CommandRunner): ClaudeModel | null {
  const model = env.CLAUDE_MODEL;
  switch (claudeLogin(env)) {
    case 'subscription':
      return new CliClaudeModel(run, {
        model,
        command: env.CLAUDE_CLI_PATH,
        env: claudeCliEnv(systemEnv(), env.CLAUDE_CONFIG_DIR),
        cwd: mkdtempSync(path.join(tmpdir(), 'pronuncia-claude-')),
      });
    case 'api_key':
      return new ApiClaudeModel(new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, authToken: null, fetch: fetchFn }), {
        model,
      });
    case 'off':
      return null;
  }
}

/** Resumo de qual login está valendo, para mostrar quando o servidor sobe. */
export function describeAi(env: Env): string {
  switch (claudeLogin(env)) {
    case 'subscription': {
      const login = env.CLAUDE_CONFIG_DIR ?? 'padrão do Claude Code';
      return `IA ligada pela assinatura do Claude (login: ${login}), modelo ${env.CLAUDE_MODEL}.`;
    }
    case 'api_key':
      return `IA ligada por chave de API, modelo ${env.CLAUDE_MODEL}.`;
    case 'off':
      return 'IA desligada: a tradução vem só do MyMemory. Para ligar, defina CLAUDE_LOGIN no arquivo .env.';
  }
}

export function createAdapters(env: Env, fetchFn: typeof fetch = fetch, run: CommandRunner = runCommand): Adapters {
  const cacheOptions = { ttlMs: DAY_MS, maxEntries: CACHE_MAX_ENTRIES };
  const cachedTranslator = (translator: Translator) =>
    new CachingTranslator(translator, new TtlCache<string>(cacheOptions));
  const myMemory = cachedTranslator(new MyMemoryTranslator(fetchFn, { email: env.MYMEMORY_EMAIL }));

  const base = {
    dictionary: CmuPhoneticDictionary.fromFile(CMUDICT_PATH),
    spellingSuggester: FrequencySpellingSuggester.fromFile(FREQUENCY_PATH),
    audio: new CachingAudioProvider(new DictionaryApiAudioProvider(fetchFn), new TtlCache<string | null>(cacheOptions)),
  };

  const claude = createClaudeModel(env, fetchFn, run);
  if (!claude) {
    return { ...base, translator: myMemory, explainer: new UnavailableExplainer(), tutor: new UnavailableTutor(), coach: new UnavailableCoach() };
  }

  return {
    ...base,
    // Cada tradutor tem o seu cache: a tradução reserva não ocupa o lugar da tradução da IA.
    translator: new FallbackTranslator(cachedTranslator(new ClaudeTranslator(claude)), myMemory),
    explainer: new CachingExplainer(new ClaudeExplainer(claude), new TtlCache<Explanation>(cacheOptions)),
    tutor: new ClaudeTutor(claude),
    coach: new ClaudeCoach(claude),
  };
}

export function buildContainer(env: Env, adapters: Adapters = createAdapters(env)): AppDependencies {
  const getPronunciation = new GetPronunciationUseCase(
    adapters.dictionary,
    adapters.audio,
    adapters.translator,
    adapters.spellingSuggester,
  );
  return {
    getPronunciationController: new GetPronunciationController(getPronunciation),
    getExplanationController: new GetExplanationController(new ExplainTextUseCase(adapters.explainer)),
    postTutorMessageController: new PostTutorMessageController(new AskTutorUseCase(adapters.tutor)),
    postSpeechCheckController: new PostSpeechCheckController(new CheckSpeechUseCase(adapters.dictionary)),
    postSpeechTipsController: new PostSpeechTipsController(new CoachSpeechUseCase(adapters.dictionary, adapters.coach)),
  };
}
