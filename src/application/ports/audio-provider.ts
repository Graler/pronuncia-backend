import { Word } from '../../domain/value-objects/word';

export interface AudioProvider {
  /** URL do mp3 com a pronúncia americana, ou null quando não há. */
  findAudioUrl(word: Word): Promise<string | null>;
}
