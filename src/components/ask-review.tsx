import {toast} from 'sonner';
import {Button} from '@/components/ui/button';

/** Link do anúncio para o profissional pedir avaliação a quem atendeu. */
export function AskReview({id}:{id:string}){
  const link=()=>`${window.location.origin}/profissional/${id}`;
  const text=()=>`Olá! Obrigado pela preferência. Pode me avaliar no Achei Aqui? É rápido e não precisa de cadastro: ${link()}`;
  return <section className="status-card">
    <strong>Peça avaliação aos seus clientes</strong>
    <p className="mt-2">Envie o link depois do atendimento. Mais avaliações ajudam você a aparecer melhor na busca.</p>
    <div className="admin-actions">
      <Button type="button" onClick={()=>{window.open(`https://wa.me/?text=${encodeURIComponent(text())}`,'_blank','noopener');}}>Pedir avaliação no WhatsApp</Button>
      <Button type="button" variant="outline" onClick={()=>{void navigator.clipboard.writeText(link()).then(()=>toast.success('Link copiado.'),()=>toast.error('Não deu para copiar o link.'));}}>Copiar link</Button>
    </div>
  </section>;
}
