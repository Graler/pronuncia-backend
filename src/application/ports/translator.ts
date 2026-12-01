export interface Translator {
  /** Tradução para português do Brasil, ou null quando o serviço não conseguiu traduzir. */
  translate(text: string): Promise<string | null>;
}
