import { z } from 'zod';

const INVALID = 'Envie um JSON com text e messages (cada mensagem com role e content).';
const params = { required_error: INVALID, invalid_type_error: INVALID };

// Só o transporte: tamanho e ordem das mensagens são regras do domínio (Conversation).
export const postTutorMessageSchema = z.object(
  {
    text: z.string(params),
    messages: z.array(
      z.object(
        { role: z.enum(['user', 'assistant'], { errorMap: () => ({ message: INVALID }) }), content: z.string(params) },
        params,
      ),
      params,
    ),
  },
  params,
);
