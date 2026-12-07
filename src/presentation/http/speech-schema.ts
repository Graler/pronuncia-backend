import { z } from 'zod';

const INVALID_CHECK = 'Envie um JSON com text e heard (texto e o que foi ouvido).';
const INVALID_TIPS = 'Envie um JSON com text e mistakes (cada erro com word e heard).';
const params = (message: string) => ({ required_error: message, invalid_type_error: message });

// Só o transporte: os limites e o conteúdo são regras do domínio (Phrase, Transcript, CoachSpeechUseCase).
export const postSpeechCheckSchema = z.object(
  { text: z.string(params(INVALID_CHECK)), heard: z.string(params(INVALID_CHECK)) },
  params(INVALID_CHECK),
);

export const postSpeechTipsSchema = z.object(
  {
    text: z.string(params(INVALID_TIPS)),
    mistakes: z.array(
      z.object({ word: z.string(params(INVALID_TIPS)), heard: z.string(params(INVALID_TIPS)) }, params(INVALID_TIPS)),
      params(INVALID_TIPS),
    ),
  },
  params(INVALID_TIPS),
);
