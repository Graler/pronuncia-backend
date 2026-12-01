import { Phoneme } from '../value-objects/phoneme';
import { PhoneticTranscription } from '../value-objects/phonetic-transcription';
import { Syllable } from '../value-objects/syllable';

// Ataques silábicos que podem abrir uma sílaba no meio da palavra.
// Grupos começados por S (st, sk, str...) ficam de fora de propósito: no meio da palavra o "s"
// vai para o fim da sílaba anterior, e "BÉS-kât" lê melhor em português do que "BÉ-skât".
const CLUSTER_ONSETS = [
  'P R', 'P L', 'P Y', 'B R', 'B L', 'B Y', 'T R', 'T W', 'D R', 'D W',
  'K R', 'K L', 'K W', 'K Y', 'G R', 'G L', 'G W', 'F R', 'F L', 'F Y',
  'TH R', 'SH R', 'M Y', 'N Y', 'V Y', 'HH Y', 'HH W',
];
const LEGAL_ONSETS: ReadonlySet<string> = new Set(CLUSTER_ONSETS);

function isLegalOnset(consonants: readonly Phoneme[]): boolean {
  if (consonants.length === 0) return true;
  if (consonants.length === 1) return consonants[0].symbol !== 'NG';
  return LEGAL_ONSETS.has(consonants.map(phoneme => phoneme.symbol).join(' '));
}

/** Divide a palavra em sílabas pelo princípio do ataque máximo. */
export function syllabify(transcription: PhoneticTranscription): Syllable[] {
  const phonemes = transcription.phonemes;
  const vowelIndexes = phonemes.flatMap((phoneme, index) => (phoneme.isVowel ? [index] : []));

  // Para cada par de vogais vizinhas, decide onde termina a sílaba da primeira.
  const boundaries = vowelIndexes.slice(0, -1).map((vowelIndex, i) => {
    const nextVowelIndex = vowelIndexes[i + 1];
    const cluster = phonemes.slice(vowelIndex + 1, nextVowelIndex);
    // O maior sufixo legal do grupo de consoantes vira o ataque da próxima sílaba.
    let onsetStart = cluster.length;
    for (let start = 0; start <= cluster.length; start++) {
      if (isLegalOnset(cluster.slice(start))) {
        onsetStart = start;
        break;
      }
    }
    return vowelIndex + 1 + onsetStart;
  });

  const starts = [0, ...boundaries];
  const ends = [...boundaries, phonemes.length];
  return starts.map((start, i) => new Syllable(phonemes.slice(start, ends[i])));
}
