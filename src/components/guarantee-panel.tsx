import {useQuery} from '@tanstack/react-query';
import {supabase} from '@/integrations/supabase/client';

/** Mostra ao profissional como está a garantia de contatos do mês. */
export function GuaranteePanel({id}:{id:string}){
  const {data:g}=useQuery({queryKey:['account','guarantee',id],staleTime:0,queryFn:async()=>{const r=await supabase.rpc('situacao_garantia',{_prof:id});if(r.error)throw r.error;return r.data?.[0]??null;}});
  if(!g?.ativa)return null;
  const reached=g.contatos>=g.meta;const used=g.seguidos>=g.max_seguidos;
  return <section className="status-card">
    <strong>Garantia do Destaque: sem contatos, o próximo mês é grátis</strong>
    <div className="mt-3 text-3xl font-bold">{g.contatos} de {g.meta}</div>
    <div className="text-sm">pessoas tocaram no seu WhatsApp nos últimos 30 dias</div>
    <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{width:`${Math.min(100,g.contatos/g.meta*100)}%`}}/></div>
    <p className="mt-3">{!g.perfil_completo?'Complete seu perfil para a garantia valer: pelo menos uma foto, horário e um texto sobre seu trabalho.'
      :used?`Você já teve ${g.max_seguidos} meses grátis seguidos pela garantia. Para continuar com o Destaque, faça um novo pagamento. Seu cadastro segue no ar de graça.`
      :reached?'Meta atingida. O próximo mês é cobrado normalmente.'
      :'Se o seu período terminar abaixo da meta, você ganha mais 30 dias automaticamente.'}</p>
    <p className="mt-2 text-sm">A mesma pessoa conta uma vez por dia. A conferência é feita no último dia do período, com os 30 dias anteriores, e vale até {g.max_seguidos} meses seguidos. A garantia vale para o Destaque pago com Pix ou 30 dias avulsos; na assinatura do cartão a cobrança é automática.</p>
  </section>;
}
