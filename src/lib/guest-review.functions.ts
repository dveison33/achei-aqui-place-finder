import { createServerFn } from '@tanstack/react-start';
import { guestReviewSchema, guestReviewResult } from './guest-review-rules';

export const startGuestReview = createServerFn({ method: 'GET' }).handler(async () => {
  const { guestReviewSession } = await import('./guest-review.server');
  await guestReviewSession();
  return { ready: true };
});

export const sendGuestReview = createServerFn({ method: 'POST' }).inputValidator(guestReviewSchema).handler(async ({ data }) => {
  if (data.website.trim()) return guestReviewResult('armadilha');
  const { guestReviewSession, reviewNetworkHash } = await import('./guest-review.server');
  const session = await guestReviewSession();
  if (!session.id) throw new Error('Não foi possível iniciar a proteção da avaliação.');
  const network = await reviewNetworkHash();
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const result = await supabaseAdmin.rpc('enviar_avaliacao_visitante', {
    _profissional: data.profissional_id, _nome: data.nome, _nota: data.nota,
    _comentario: data.comentario, _rede: network, _visitante: session.id,
  });
  // Never log visitor details, network identifiers, session data, or provider error bodies.
  return guestReviewResult(result.error ? 'erro' : result.data ?? 'erro');
});