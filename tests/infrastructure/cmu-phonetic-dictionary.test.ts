import { describe, expect, it } from 'vitest';
import { Word } from '../../src/domain/value-objects/word';
import { CmuPhoneticDictionary } from '../../src/infrastructure/dictionary/cmu-phonetic-dictionary';

const symbols = async (dict: CmuPhoneticDictionary, word: string) => {
  const transcription = await dict.lookup(Word.create(word));
  return transcription?.phonemes.map(p => `${p.symbol}${p.stress ?? ''}`).join(' ') ?? null;
};

describe('CmuPhoneticDictionary', () => {
  const dict = CmuPhoneticDictionary.fromText(
    [
      'where W EH1 R',
      'where(2) HH W EH1 R',
      "don't D OW1 N T",
      'mother-in-law M AH1 DH ER0 IH0 N L AO2',
      'aalborg AO1 L B AO0 R G # place, danish',
      'hmm HH M',
      '',
    ].join('\n'),
  );

  it('usa a primeira pronúncia quando há variantes', async () => {
    expect(await symbols(dict, 'where')).toBe('W EH1 R');
  });

  it('encontra contrações e palavras com hífen', async () => {
    expect(await symbols(dict, "don't")).toBe('D OW1 N T');
    expect(await symbols(dict, 'mother-in-law')).toBe('M AH1 DH ER0 IH0 N L AO2');
  });

  it('ignora o comentário no fim da linha', async () => {
    expect(await symbols(dict, 'aalborg')).toBe('AO1 L B AO0 R G');
  });

  it('devolve null para palavra ausente', async () => {
    expect(await symbols(dict, 'floripa')).toBeNull();
  });

  it('trata entrada sem vogal (interjeição) como ausente, sem lançar erro', async () => {
    expect(await symbols(dict, 'hmm')).toBeNull();
  });

  it('busca sem diferenciar maiúsculas', async () => {
    expect(await symbols(dict, 'WHERE')).toBe('W EH1 R');
  });

  it('carrega o arquivo real do CMU', async () => {
    const real = CmuPhoneticDictionary.fromFile('resources/cmudict.dict');
    expect(await symbols(real, 'computer')).toBe('K AH0 M P Y UW1 T ER0');
  });
});
