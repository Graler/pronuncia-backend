import { Explanation } from '../../application/dto/explanation';
import { Explainer } from '../../application/ports/explainer';
import { PronunciationCoach } from '../../application/ports/pronunciation-coach';
import { Tutor } from '../../application/ports/tutor';

/** Usados quando não há chave da API: a IA fica indisponível e o resto da aplicação segue. */
export class UnavailableExplainer implements Explainer {
  async explain(): Promise<Explanation | null> {
    return null;
  }
}

export class UnavailableTutor implements Tutor {
  async reply(): Promise<string | null> {
    return null;
  }
}

export class UnavailableCoach implements PronunciationCoach {
  async tips(): Promise<null> {
    return null;
  }
}
