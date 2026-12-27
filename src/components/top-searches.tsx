import {useQuery} from '@tanstack/react-query';
import {Link} from '@tanstack/react-router';
import {supabase} from '@/integrations/supabase/client';
import {subcategories} from '@/lib/subcategories';

const options=Object.values(subcategories).flat();
const plain=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const suggestions=['Eletricista','Pizza','Encanador','Hambúrguer','Conserto de celular','Açaí','Pedreiro','Manutenção de ar-condicionado','Mecânico','Diarista'];

/** Conta só os itens conhecidos (nada do que a pessoa digita fora da lista é gravado). */
export function countSearch(term:string){
  const found=options.find(([label,value])=>plain(term)===plain(value)||plain(term)===plain(label));
  if(found)void supabase.from('buscas').insert({termo:found[1]}).then(()=>{});
}

export function TopSearches({cidade}:{cidade:string|undefined}){
  const top=useQuery({queryKey:['top-searches'],staleTime:5*60*1000,queryFn:async()=>{const r=await supabase.rpc('mais_procuradas');if(r.error)throw r.error;return r.data||[];}});
  const real=(top.data||[]).map(t=>t.termo).filter(t=>options.some(([,v])=>v===t));
  const list=[...new Set([...real,...suggestions])].slice(0,10);
  return <div className="mb-6">
    <h3 className="text-lg font-bold mb-3">{real.length>=10?'As 10 mais procuradas':'Sugestões para você'}</h3>
    <div className="flex flex-wrap gap-2">{list.map((q,i)=><Link key={q} to="/" hash="lista" search={{cidade,q}} onClick={()=>countSearch(q)} className="rounded-full border px-3 py-2 text-sm"><strong className="text-primary">{i+1}.</strong> {q}</Link>)}</div>
  </div>;
}
