import { Translator } from '../../application/ports/translator';

/** Decorator: quando o primeiro tradutor não consegue, usa o reserva. */
export class FallbackTranslator implements Translator {
  constructor(
    private readonly primary: Translator,
    private readonly secondary: Translator,
  ) {}

  async translate(text: string): Promise<string | null> {
    return (await this.primary.translate(text)) ?? this.secondary.translate(text);
  }
}
