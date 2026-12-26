import {useEffect,useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {supabase} from '@/integrations/supabase/client';

const plans=[{id:'normal',label:'Normal · R$ 19,90'},{id:'destaque',label:'Destaque · R$ 39,90'}] as const;

export function PlanPayment(){
  const [busy,setBusy]=useState(false);
  const qc=useQueryClient();

  // Na volta do Mercado Pago, o servidor confere o pagamento antes de liberar.
  useEffect(()=>{
    const id=new URLSearchParams(window.location.search).get('payment_id');
    if(!id||!/^\d+$/.test(id))return;
    supabase.functions.invoke('pagamentos',{body:{acao:'confirmar',payment_id:id}}).then(({data,error})=>{
      if(error){toast.error('Não foi possível confirmar o pagamento agora.');return;}
      if(data?.status==='aprovado'){toast.success('Pagamento confirmado.');qc.invalidateQueries();}
      else if(data?.status==='pendente')toast.info('Pagamento em processamento.');
      window.history.replaceState(null,'',window.location.pathname);
    });
  },[qc]);

  async function pay(plano:'normal'|'destaque'){
    setBusy(true);
    const {data,error}=await supabase.functions.invoke('pagamentos',{body:{acao:'criar',plano}});
    if(error||!data?.url){toast.error('Não foi possível abrir o pagamento.');setBusy(false);return;}
    window.location.href=data.url;
  }

  return <section className="status-card">
    <strong>Renovar por 30 dias</strong>
    <div className="mt-2">Pix ou cartão pelo Mercado Pago. Os dias são somados ao período que você já tem.</div>
    <div className="admin-actions">{plans.map(p=><Button key={p.id} variant="outline" disabled={busy} onClick={()=>pay(p.id)}>{p.label}</Button>)}</div>
  </section>;
}
