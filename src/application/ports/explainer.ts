import { Explanation } from '../dto/explanation';

export interface Explainer {
  /** Explicação em pt-BR de uma palavra ou frase em inglês, ou null quando não conseguiu explicar. */
  explain(text: string): Promise<Explanation | null>;
}
