import {useQuery} from '@tanstack/react-query';
import {supabase} from '@/integrations/supabase/client';

const channels=[{tipo:'whatsapp',label:'WhatsApp'},{tipo:'instagram',label:'Instagram'}] as const;

/** Toques nos botões de contato; o banco só deixa o dono (ou o admin) ler. */
export function ClickPanel({id}:{id:string}){
  const stats=useQuery({queryKey:['account','clicks',id],staleTime:0,queryFn:async()=>{
    const since=new Date(Date.now()-30*24*60*60*1000).toISOString();
    return Promise.all(channels.map(async c=>{
      const count=async(from?:string)=>{
        let q=supabase.from('cliques').select('id',{count:'exact',head:true}).eq('profissional_id',id).eq('tipo',c.tipo);
        if(from)q=q.gte('created_at',from);
        const r=await q;if(r.error)throw r.error;return r.count||0;
      };
      return {...c,month:await count(since),total:await count()};
    }));
  }});
  return <section className="status-card">
    <strong>Contatos recebidos pelo seu anúncio</strong>
    {stats.isError?<p className="mt-2">Não foi possível carregar os números agora.</p>:
    <div className="mt-3 grid grid-cols-2 gap-3">{channels.map(c=>{const n=stats.data?.find(s=>s.tipo===c.tipo);return <div key={c.tipo} className="rounded-lg border p-3">
      <div className="text-sm font-semibold">{c.label}</div>
      <div className="text-3xl font-bold">{n?n.month:'…'}</div>
      <div className="text-sm">nos últimos 30 dias</div>
      <div className="text-sm mt-1">Total: {n?n.total:'…'}</div>
    </div>;})}</div>}
    <p className="mt-2 text-sm">Cada número conta um toque no botão, não uma pessoa diferente nem uma conversa iniciada.</p>
  </section>;
}
