import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Link } from '@tanstack/react-router';
import { Star } from 'lucide-react';
import { startGuestReview, sendGuestReview } from '@/lib/guest-review.functions';
import { guestReviewSchema } from '@/lib/guest-review-rules';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Button } from './ui/button';

export function GuestReview({ id }: { id: string }) {
  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState('');
  const start = useServerFn(startGuestReview);
  const send = useServerFn(sendGuestReview);
  const qc = useQueryClient();
  const session = useQuery({ queryKey: ['guest-review-session'], queryFn: () => start(), staleTime: 0, retry: false });
  const mutation = useMutation({ mutationFn: send, onSuccess: result => {
    setMessage(result.message);
    if (result.ok) qc.invalidateQueries({ queryKey: ['admin'] });
  }, onError: () => setMessage('Não foi possível enviar agora. Tente novamente mais tarde.') });
  return <section className="mt-6"><h3 className="text-xl font-bold mb-3">Avaliar sem criar conta</h3><p className="text-sm text-muted-foreground mb-4">Informe somente seu nome, estrelas e comentário. O administrador verá seu nome para moderação. Após a aprovação, seu nome aparecerá ao lado do comentário no perfil público.</p>
    <form aria-label="Avaliação sem conta" className="edit-form" onSubmit={e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const parsed = guestReviewSchema.safeParse({ profissional_id: id, nome: String(f.get('nome')), nota: rating, comentario: String(f.get('comentario')), website: String(f.get('website') ?? '') });
      if (!parsed.success) { setMessage('Informe nome de 2 a 100 caracteres, escolha de 1 a 5 estrelas e escreva um comentário de até 2.000 caracteres.'); return; }
      mutation.mutate({ data: parsed.data });
    }}>
      <label>Seu nome<Input name="nome" autoComplete="name" required minLength={2} maxLength={100} /></label>
      <fieldset><legend className="text-sm font-semibold mb-2">Estrelas (1 a 5)</legend><div className="flex gap-2" role="group" aria-label="Escolha sua nota">{[1,2,3,4,5].map(n => <Button key={n} type="button" variant={rating === n ? 'default' : 'outline'} aria-pressed={rating === n} aria-label={`${n} ${n === 1 ? 'estrela' : 'estrelas'}`} className="min-h-12 min-w-12" onClick={() => setRating(n)}><Star size={20} fill={rating >= n ? 'currentColor' : 'none'}/><span className="sr-only">{n}</span></Button>)}</div></fieldset>
      <label>Seu comentário<Textarea name="comentario" required minLength={1} maxLength={2000} rows={4}/></label>
      <div hidden aria-hidden="true"><label>Deixe este campo vazio<Input name="website" tabIndex={-1} autoComplete="off" maxLength={200}/></label></div>
      <p className="text-xs text-muted-foreground">Até 10 avaliações por hora por rede e uma por profissional a cada 24 horas neste navegador. Não inclua telefone, e-mail ou dados de terceiros no comentário. <Link to="/privacidade" className="underline">Política de privacidade</Link></p>
      {session.isError && <p role="alert">Não foi possível iniciar a proteção. <Button type="button" variant="outline" onClick={() => session.refetch()}>Tentar novamente</Button></p>}
      <Button disabled={!session.data?.ready || mutation.isPending || mutation.data?.ok}>{mutation.isPending ? 'Enviando…' : 'Enviar avaliação para análise'}</Button>
      {message && <p role={mutation.data?.ok ? 'status' : 'alert'} className="status-card">{message}</p>}
    </form></section>;
}