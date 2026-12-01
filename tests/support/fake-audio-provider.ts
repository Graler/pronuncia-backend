import { AudioProvider } from '../../src/application/ports/audio-provider';
import { Word } from '../../src/domain/value-objects/word';

export class FakeAudioProvider implements AudioProvider {
  failing = false;
  readonly calls: string[] = [];

  constructor(private readonly urls: Record<string, string> = {}) {}

  async findAudioUrl(word: Word): Promise<string | null> {
    this.calls.push(word.value);
    if (this.failing) throw new Error('áudio fora do ar');
    return this.urls[word.value] ?? null;
  }
}
