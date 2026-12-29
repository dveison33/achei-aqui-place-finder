import {useState} from 'react';
import {Link} from '@tanstack/react-router';
import {useQuery} from '@tanstack/react-query';
import {Button} from '@/components/ui/button';
import {getMarkets} from '@/lib/directory.functions';
import {whatsappUrl} from '@/lib/directory-rules';
import {isOpenNow} from '@/lib/hours';
import {distanceKm,formatDistance} from '@/lib/distance';

type Point={latitude:number;longitude:number};

const TEXT={mercado:{title:'Mercado perto de mim',busca:'supermercado',botao:'Ver todos os mercados no Google Maps',erro:'Não foi possível carregar os mercadinhos.',vazio:'Ainda não há mercado cadastrado no Achei Aqui.'},academia:{title:'Academia perto de mim',busca:'academia',botao:'Ver todas as academias no Google Maps',erro:'Não foi possível carregar as academias.',vazio:'Ainda não há academia cadastrada no Achei Aqui.'}};

/** Mercadinhos ou academias cadastrados, do mais perto ao mais longe. A localização não sai do aparelho. */
export function NearbyMarkets({cidade,tipo='mercado'}:{cidade?:string|undefined;tipo?:'mercado'|'academia'}){
  const t=TEXT[tipo];
  const [here,setHere]=useState<Point|null>(null);
  const [status,setStatus]=useState<'idle'|'locating'|'error'>('idle');
  const markets=useQuery({queryKey:['markets',tipo,cidade||''],queryFn:()=>getMarkets({data:cidade?{cidade,tipo}:{tipo}})});
  const locate=()=>{
    if(!navigator.geolocation){setStatus('error');return;}
    setStatus('locating');
    navigator.geolocation.getCurrentPosition(
      p=>{setHere({latitude:p.coords.latitude,longitude:p.coords.longitude});setStatus('idle');},
      ()=>setStatus('error'),{enableHighAccuracy:true,timeout:15000,maximumAge:60000});
  };
  const list=here?(markets.data||[]).map(m=>({...m,km:distanceKm(here,m)})).sort((a,b)=>a.km-b.km):[];
  return <section id="lista" className="container-wide py-8 grid gap-4">
    <h2 className="text-2xl font-bold">{t.title}</h2>
    <p className="text-sm text-muted-foreground">Sua localização é usada só no seu aparelho para calcular a distância. Ela não é salva no Achei Aqui. No botão do Google Maps, o mapa é aberto pelo Google.</p>
    <Button type="button" className="h-12" disabled={status==='locating'} onClick={locate}>{status==='locating'?'Procurando você…':here?'Atualizar minha localização':'Usar minha localização'}</Button>
    <Button asChild variant="outline" className="h-12"><a href={`https://www.google.com/maps/search/${here?`${t.busca}/@${here.latitude},${here.longitude},15z`:`?api=1&query=${t.busca}+perto+de+mim`}`} target="_blank" rel="noopener noreferrer">{t.botao}</a></Button>
    {status==='error'&&<p role="alert" className="text-sm">Não consegui pegar sua localização. Ative o GPS, permita o acesso no navegador e tente de novo.</p>}
    {markets.isError&&<p role="alert" className="text-sm">{t.erro} Tente novamente.</p>}
    {here&&markets.data&&!list.length&&<p>{t.vazio} Use o botão do Google Maps acima.</p>}
    {list.map(m=>{const open=isOpenNow(m.horario);return <div key={m.id} className="admin-card">
      <strong>{m.nome}</strong>
      <p className="text-sm">{formatDistance(m.km)} em linha reta{m.bairro?` · ${m.bairro}`:''}{open!==null&&<span className={`font-bold ${open?'text-green-700':'text-red-700'}`}> · {open?'Aberto':'Fechado'}</span>}</p>
      <div className="flex flex-wrap gap-3 mt-3">
        {m.perfil?<Button asChild><Link to="/profissional/$id" params={{id:m.id}}>Ver e falar</Link></Button>:m.whatsapp&&<Button asChild><a href={whatsappUrl(m.whatsapp)} target="_blank" rel="noopener noreferrer">WhatsApp</a></Button>}
        <Button asChild variant="outline"><a href={`https://www.google.com/maps/dir/?api=1&destination=${m.latitude},${m.longitude}`} target="_blank" rel="noopener noreferrer">Como chegar</a></Button>
      </div>
    </div>;})}
  </section>;
}
