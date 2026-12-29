import {useEffect,useState} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {supabase} from '@/integrations/supabase/client';

const plans=[{id:'destaque',label:'Destaque · R$ 19,90'}] as const;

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

  const [active,setActive]=useState<string|null>(null);
  const [email,setEmail]=useState('');
  // Confere a assinatura mensal (e registra cobranças já aprovadas).
  useEffect(()=>{
    void supabase.auth.getUser().then(r=>setEmail(v=>v||r.data.user?.email||''));
    void supabase.functions.invoke('pagamentos',{body:{acao:'situacao'}}).then(({data})=>setActive(data?.plano||null));
  },[]);

  async function subscribe(plano:'destaque'){
    setBusy(true);
    const {data,error}=await supabase.functions.invoke('pagamentos',{body:{acao:'assinar',plano,email}});
    if(error||!data?.url){toast.error(data?.erro||'Não foi possível abrir a assinatura. Confira o e-mail do Mercado Pago.');setBusy(false);return;}
    window.location.href=data.url;
  }

  async function cancel(){
    if(!window.confirm('Cancelar a cobrança automática? Os dias já pagos continuam valendo.'))return;
    setBusy(true);
    const {error}=await supabase.functions.invoke('pagamentos',{body:{acao:'cancelar'}});
    setBusy(false);
    if(error){toast.error('Não foi possível cancelar agora. Tente novamente.');return;}
    setActive(null);toast.success('Assinatura cancelada.');
  }

  async function pay(plano:'destaque'){
    setBusy(true);
    const {data,error}=await supabase.functions.invoke('pagamentos',{body:{acao:'criar',plano}});
    if(error||!data?.url){toast.error('Não foi possível abrir o pagamento.');setBusy(false);return;}
    window.location.href=data.url;
  }

  return <section className="status-card">
    <strong className="block">Apareça em primeiro com o Destaque</strong>
    <div className="mt-2">Seu cadastro é grátis para sempre. O Destaque é opcional.</div>
    <strong className="mt-4 block">Assinatura mensal no cartão</strong>
    {active?<><div className="mt-2">Cobrança automática ativa no plano Destaque.</div><Button variant="outline" className="mt-2" disabled={busy} onClick={cancel}>Cancelar assinatura</Button></>:<>
      <div className="mt-2">Renova sozinha todo mês.</div>
      <label className="mt-2 block text-sm">E-mail da sua conta Mercado Pago<Input type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
      <div className="admin-actions">{plans.map(p=><Button key={p.id} disabled={busy||!email} onClick={()=>subscribe(p.id)}>{p.label} por mês</Button>)}</div>
    </>}
    <strong className="mt-4 block">Ou pague 30 dias com Pix</strong>
    <div className="mt-2">Pix ou cartão, sem cobrança automática. Se você já tem Destaque, os dias são somados.</div>
    <div className="admin-actions">{plans.map(p=><Button key={p.id} variant="outline" disabled={busy} onClick={()=>pay(p.id)}>{p.label}</Button>)}</div>
  </section>;
}
