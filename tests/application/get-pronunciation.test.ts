import { beforeEach, describe, expect, it } from 'vitest';
import { GetPronunciationUseCase } from '../../src/application/use-cases/get-pronunciation';
import { InvalidTextError, WordNotFoundError } from '../../src/domain/errors/pronunciation-errors';
import { SPECIAL_SOUNDS } from '../../src/domain/value-objects/special-sound';
import { FakeAudioProvider } from '../support/fake-audio-provider';
import { FakePhoneticDictionary } from '../support/fake-phonetic-dictionary';
import { FakeSpellingSuggester } from '../support/fake-spelling-suggester';
import { FakeTranslator } from '../support/fake-translator';

describe('GetPronunciationUseCase', () => {
  let dictionary: FakePhoneticDictionary;
  let audio: FakeAudioProvider;
  let translator: FakeTranslator;
  let suggester: FakeSpellingSuggester;
  let useCase: GetPronunciationUseCase;

  beforeEach(() => {
    dictionary = new FakePhoneticDictionary({
      where: 'W EH1 R',
      are: 'AA1 R',
      you: 'Y UW1',
      i: 'AY1',
      love: 'L AH1 V',
      say: 'S EY1',
      hello: 'HH AH0 L OW1',
      self: 'S EH1 L F',
      driving: 'D R AY1 V IH0 NG',
      flora: 'F L AO1 R AH0',
    });
    audio = new FakeAudioProvider({ where: 'https://x/where-us.mp3' });
    translator = new FakeTranslator('onde');
    suggester = new FakeSpellingSuggester({ wher: ['whir', 'where'], floripa: ['flora'], zzzz: [] });
    useCase = new GetPronunciationUseCase(dictionary, audio, translator, suggester);
  });

  it('pronuncia uma palavra com tradução e áudio', async () => {
    expect(await useCase.execute({ text: 'Where?' })).toEqual({
      text: 'Where?',
      respelling: 'UÉR',
      words: [{ word: 'Where', found: true, respelling: 'UÉR', syllables: [{ text: 'UÉR', stressed: true }], ipa: 'wɛr' }],
      specialSounds: [SPECIAL_SOUNDS.r],
      suggestion: null,
      translation: 'onde',
      audioUrl: 'https://x/where-us.mp3',
    });
    expect(audio.calls).toEqual(['where']);
  });

  it('pronuncia frase palavra por palavra, sem áudio, marcando a desconhecida', async () => {
    translator.result = 'Eu amo Floripa!';
    const output = await useCase.execute({ text: 'I love Floripa!' });

    expect(output.respelling).toBe('ÁI LÂV Floripa');
    expect(output.words[2]).toEqual({ word: 'Floripa', found: false });
    expect(output.translation).toBe('Eu amo Floripa!');
    expect(output.audioUrl).toBeNull();
    expect(audio.calls).toEqual([]);
    expect(translator.calls).toEqual(['I love Floripa!']);
  });

  it('junta os sons especiais da frase sem repetir', async () => {
    const output = await useCase.execute({ text: 'where are you' });
    expect(output.respelling).toBe('UÉR ÁR IÚ');
    expect(output.specialSounds).toEqual([SPECIAL_SOUNDS.r]);
  });

  it('encontra palavra entre aspas simples', async () => {
    const output = await useCase.execute({ text: "say 'hello'" });
    expect(output.respelling).toBe("SÊI hâ-LÔU");
    expect(output.words[1]).toMatchObject({ word: "'hello'", found: true, ipa: 'həˈloʊ' });
  });

  it('pronuncia composto com hífen pelas partes quando o dicionário não tem o composto', async () => {
    const output = await useCase.execute({ text: 'self-driving' });
    expect(output.words[0]).toMatchObject({ word: 'self-driving', found: true, respelling: 'SÉLF-DRÁI-ving' });
  });

  it('marca composto como desconhecido se alguma parte faltar', async () => {
    const output = await useCase.execute({ text: 'self-floripa love' });
    expect(output.words[0]).toEqual({ word: 'self-floripa', found: false });
  });

  it('lança WordNotFoundError quando nenhuma palavra existe', async () => {
    await expect(useCase.execute({ text: 'Floripa' })).rejects.toThrow(WordNotFoundError);
  });

  it('sugere a forma certa trocando só as palavras erradas, pulando candidato sem pronúncia', async () => {
    const output = await useCase.execute({ text: 'Wher are you?' });
    expect(output.suggestion).toBe('Where are you?');
    expect(output.words[0]).toEqual({ word: 'Wher', found: false });
  });

  it('não consulta o sugestor quando todas as palavras existem', async () => {
    expect((await useCase.execute({ text: 'where are you' })).suggestion).toBeNull();
    expect(suggester.calls).toEqual([]);
  });

  it('não sugere para nome próprio no meio da frase', async () => {
    expect((await useCase.execute({ text: 'I love Floripa' })).suggestion).toBeNull();
    expect(suggester.calls).toEqual([]);
  });

  it('a falha do sugestor não derruba a pronúncia', async () => {
    suggester.failing = true;
    const output = await useCase.execute({ text: 'wher are you' });
    expect(output.suggestion).toBeNull();
    expect(output.respelling).toContain('ÁR');
  });

  it('quando nenhuma palavra existe, o erro carrega a sugestão', async () => {
    await expect(useCase.execute({ text: 'wher' })).rejects.toMatchObject({ code: 'word_not_found', suggestion: 'where' });
    await expect(useCase.execute({ text: 'zzzz' })).rejects.toMatchObject({ code: 'word_not_found', suggestion: null });
  });

  it('devolve translation null quando o tradutor falha', async () => {
    translator.failing = true;
    expect((await useCase.execute({ text: 'where' })).translation).toBeNull();
  });

  it('devolve audioUrl null quando o áudio falha', async () => {
    audio.failing = true;
    expect((await useCase.execute({ text: 'where' })).audioUrl).toBeNull();
  });

  it('propaga InvalidTextError para texto inválido, sem chamar os serviços', async () => {
    await expect(useCase.execute({ text: '2 cats' })).rejects.toThrow(InvalidTextError);
    expect(translator.calls).toEqual([]);
  });

  it('propaga falha inesperada do dicionário', async () => {
    dictionary.failing = true;
    await expect(useCase.execute({ text: 'where' })).rejects.toThrow('dicionário quebrado');
  });
});
