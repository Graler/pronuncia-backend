import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { Word } from '../../src/domain/value-objects/word';
import { FrequencySpellingSuggester } from '../../src/infrastructure/dictionary/frequency-spelling-suggester';

const LIST = [
  'the 900',
  'water 800',
  'waiter 700',
  'walter 600',
  'wetter 500',
  'matter 400',
  'latter 300',
  'beautiful 250',
  'receive 240',
  'tomorrow 230',
  'definitely 220',
  "don't 210",
  'café 200',
  '',
  'go 190',
].join('\n');

const suggest = (text: string) => FrequencySpellingSuggester.fromText(LIST).suggest(Word.create(text));

describe('FrequencySpellingSuggester', () => {
  it('sugere pela menor distância e, no empate, pela maior frequência, até 5', async () => {
    expect(await suggest('watter')).toEqual(['water', 'waiter', 'walter', 'wetter', 'matter']);
  });

  it.each([
    ['beatiful', 'beautiful'],
    ['recieve', 'receive'],
    ['tommorow', 'tomorrow'],
    ['definately', 'definitely'],
    ['teh', 'the'],
  ])('corrige %s para %s', async (typed, expected) => {
    expect((await suggest(typed))[0]).toBe(expected);
  });

  it.each([
    ['watter', ['matter 900', 'water 100'], 'water'],
    ['wich', ['with 900', 'which 100'], 'which'],
    ['wher', ['her 900', 'when 800', 'where 700'], 'where'],
    ['helo', ['help 900', 'hello 100'], 'hello'],
  ])('a mesma distância: letra a menos ou a mais vence troca de letra, mesmo menos frequente (%s)', async (typed, list, expected) => {
    const suggester = FrequencySpellingSuggester.fromText(list.join('\n'));
    expect((await suggester.suggest(Word.create(typed)))[0]).toBe(expected);
  });

  it('não sugere a própria palavra, nem palavra curta a distância 2, nem quando nada se parece', async () => {
    expect(await suggest('water')).not.toContain('water');
    expect(await suggest('tsx')).toEqual([]);
    expect(await suggest('zzzzzz')).toEqual([]);
  });

  it('ignora linhas em branco e palavras fora de a-z e apóstrofo', async () => {
    expect(await suggest('caf')).toEqual([]);
    expect(await suggest('dont')).toEqual(["don't"]);
  });

  it('com a lista real, sugere water para watter e beautiful para beatiful', async () => {
    const real = FrequencySpellingSuggester.fromFile(path.resolve(__dirname, '../../resources/en_50k.txt'));
    expect(await real.suggest(Word.create('watter'))).toContain('water');
    expect(await real.suggest(Word.create('beatiful'))).toContain('beautiful');
  });
});
