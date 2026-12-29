import {useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {supabase} from '@/integrations/supabase/client';
import {Input} from '@/components/ui/input';
import {Button} from '@/components/ui/button';

const day=(d:Date)=>d.toLocaleDateString('en-CA',{timeZone:'America/Fortaleza'});
const lastMonth=()=>{const to=new Date(),from=new Date(to);from.setMonth(from.getMonth()-1);return {de:day(from),ate:day(to)};};
const money=(v:number)=>v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});

/** Pagamentos de Destaque confirmados pelo Mercado Pago no período. Só o administrador consegue ler. */
export function AdminEarnings({names}:{names:Record<string,string>}){
  const [range,setRange]=useState(lastMonth);
  const valid=!!range.de&&!!range.ate&&range.de<=range.ate;
  const list=useQuery({queryKey:['admin','earnings',range.de,range.ate],enabled:valid,queryFn:async()=>{
    const r=await supabase.from('pagamentos').select('mp_payment_id,profissional_id,valor,created_at').eq('plano','destaque')
      .gte('created_at',`${range.de}T00:00:00-03:00`).lte('created_at',`${range.ate}T23:59:59.999-03:00`).order('created_at',{ascending:false}).limit(1000);
    if(r.error)throw r.error;return r.data;}});
  const total=(list.data||[]).reduce((n,p)=>n+Number(p.valor),0);
  return <section className="grid gap-3">
    <h2 className="text-xl font-bold">Ganhos com Destaque</h2>
    <div className="grid grid-cols-2 gap-2">
      <label>De<Input type="date" value={range.de} onChange={e=>setRange({...range,de:e.target.value})}/></label>
      <label>Até<Input type="date" value={range.ate} onChange={e=>setRange({...range,ate:e.target.value})}/></label>
    </div>
    <Button type="button" variant="outline" onClick={()=>setRange(lastMonth())}>Último mês</Button>
    {!valid&&<p role="alert" className="text-sm">A data inicial precisa ser antes da final.</p>}
    {list.isError&&<p role="alert" className="text-sm">Não foi possível carregar os pagamentos.</p>}
    {valid&&list.data&&<>
      <div className="admin-card"><p className="text-sm">Total no período (sem descontar a taxa do Mercado Pago)</p><strong className="text-3xl">{money(total)}</strong><p className="text-sm">{list.data.length} {list.data.length===1?'pagamento':'pagamentos'}</p></div>
      {list.data.map(p=><div key={p.mp_payment_id} className="admin-card flex items-center justify-between gap-3"><span><strong>{names[p.profissional_id]||'Cadastro'}</strong><br/><small>{new Date(p.created_at).toLocaleDateString('pt-BR')}</small></span><strong>{money(Number(p.valor))}</strong></div>)}
    </>}
  </section>;
}
