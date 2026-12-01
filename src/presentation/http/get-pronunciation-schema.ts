import { z } from 'zod';

// Só o transporte: o conteúdo do texto é validado pelo domínio (Phrase).
export const getPronunciationQuerySchema = z.object({
  text: z.string({
    required_error: 'Informe o parâmetro text.',
    invalid_type_error: 'Informe o parâmetro text uma única vez.',
  }),
});
