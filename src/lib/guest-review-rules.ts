import { z } from 'zod';

export const guestReviewSchema = z.object({
  profissional_id: z.string().uuid(),
  nome: z.string().trim().min(2).max(100),
  nota: z.number().int().min(1).max(5),
  comentario: z.string().trim().min(1).max(2000),
  website: z.string().max(200).default(''),
}).strict();

export function guestReviewResult(code: string) {
  const messages: Record<string, string> = {
    ok: 'Avaliação enviada. Ela aparecerá somente depois da aprovação do administrador.',
    visitante: 'Você já avaliou este profissional nas últimas 24 horas. Aguarde esse prazo para enviar outra avaliação.',
    rede: 'Sua rede atingiu o limite de 10 avaliações por hora. Aguarde até uma hora e tente novamente. Pessoas na mesma rede compartilham esse limite.',
    armadilha: 'Não foi possível enviar a avaliação. Deixe o campo de verificação vazio e tente novamente.',
    indisponivel: 'Este cadastro não está disponível para avaliações.',
  };
  return { ok: code === 'ok', message: messages[code] ?? 'Não foi possível enviar agora. Tente novamente mais tarde.' };
}