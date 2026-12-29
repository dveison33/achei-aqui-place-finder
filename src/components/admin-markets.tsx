import {useState} from 'react';
import {useMutation,useQuery,useQueryClient} from '@tanstack/react-query';
import {toast} from 'sonner';
import {supabase} from '@/integrations/supabase/client';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {LocationMap,type Point} from '@/components/location-map';

/** O administrador cadastra mercados e academias só com nome e local; o banco só aceita a conta dele. */
export function AdminMarkets(){
  const qc=useQueryClient();
  const [nome,setNome]=useState('');
  const [whatsapp,setWhatsapp]=useState('');
  const [tipo,setTipo]=useState<'mercado'|'academia'>('mercado');
  const [point,setPoint]=useState<Point|null>(null);
  const list=useQuery({queryKey:['admin','markets'],queryFn:async()=>{const r=await supabase.from('mercados').select('id,nome,tipo').order('nome');if(r.error)throw r.error;return r.data;}});
  const refresh=()=>{void qc.invalidateQueries({queryKey:['admin','markets']});void qc.invalidateQueries({queryKey:['markets']});};
  const add=useMutation({mutationFn:async()=>{
    if(nome.trim().length<2)throw new Error('Digite o nome.');
    if(!point)throw new Error('Marque o local no mapa.');
    const digits=whatsapp.replace(/\D/g,'');
    if(digits&&(digits.length<10||digits.length>15))throw new Error('Confira o WhatsApp com DDD.');
    const city=await supabase.from('cidades').select('id').eq('slug','crateus-ce').single();
    if(city.error)throw new Error('Não foi possível achar a cidade.');
    const r=await supabase.from('mercados').insert({cidade_id:city.data.id,tipo,nome:nome.trim(),whatsapp:digits,latitude:point.latitude,longitude:point.longitude});
    if(r.error)throw new Error('Não foi possível salvar.');
  },onSuccess:()=>{setNome('');setWhatsapp('');setPoint(null);refresh();toast.success(tipo==='academia'?'Academia cadastrada.':'Mercado cadastrado.');},onError:e=>toast.error(e.message)});
  const remove=useMutation({mutationFn:async(id:string)=>{const r=await supabase.from('mercados').delete().eq('id',id);if(r.error)throw new Error('Não foi possível apagar.');},onSuccess:refresh,onError:e=>toast.error(e.message)});
  return <section className="grid gap-3">
    <h2 className="text-xl font-bold mt-6">Cadastrar mercado ou academia</h2>
    <div className="grid grid-cols-2 gap-2">{(['mercado','academia'] as const).map(v=><Button key={v} type="button" variant={tipo===v?'default':'outline'} onClick={()=>setTipo(v)}>{v==='mercado'?'Mercado':'Academia'}</Button>)}</div>
    <label>Nome<Input value={nome} onChange={e=>setNome(e.target.value)} maxLength={100}/></label>
    <label>WhatsApp com DDD (opcional)<Input type="tel" value={whatsapp} onChange={e=>setWhatsapp(e.target.value)}/></label>
    <p className="text-sm">No local, toque em “Usar minha localização atual”. De longe, busque a rua ou toque no mapa.</p>
    <LocationMap value={point} onPick={setPoint}/>
    {point&&<p className="text-sm">Local marcado.</p>}
    <Button type="button" className="h-12" disabled={add.isPending} onClick={()=>add.mutate()}>{add.isPending?'Salvando…':'Salvar'}</Button>
    {list.isError&&<p className="text-sm">Não foi possível carregar a lista.</p>}
    {list.data?.map(m=><div key={m.id} className="admin-card flex items-center justify-between gap-3"><span><strong>{m.nome}</strong> · {m.tipo==='academia'?'Academia':'Mercado'}</span><Button type="button" variant="outline" disabled={remove.isPending} onClick={()=>{if(confirm(`Apagar ${m.nome}?`))remove.mutate(m.id);}}>Apagar</Button></div>)}
  </section>;
}
