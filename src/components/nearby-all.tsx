import {useState} from 'react';
import {Link} from '@tanstack/react-router';
import {useQuery} from '@tanstack/react-query';
import {Button} from '@/components/ui/button';
import {getPlaces} from '@/lib/directory.functions';
import {whatsappUrl} from '@/lib/directory-rules';
import {isOpenNow} from '@/lib/hours';
import {distanceKm,formatDistance} from '@/lib/distance';

const RAIO_KM=2;
type Point={latitude:number;longitude:number};

/** Tudo o que está a até 2 km, do mais perto ao mais longe. A localização não sai do aparelho. */
export function NearbyAll({cidade}:{cidade?:string|undefined}){
  const [here,setHere]=useState<Point|null>(null);
  const [status,setStatus]=useState<'idle'|'locating'|'error'>('idle');
  const places=useQuery({queryKey:['places',cidade||''],queryFn:()=>getPlaces({data:cidade?{cidade}:{}})});
  const locate=()=>{
    if(!navigator.geolocation){setStatus('error');return;}
    setStatus('locating');
    navigator.geolocation.getCurrentPosition(
      p=>{setHere({latitude:p.coords.latitude,longitude:p.coords.longitude});setStatus('idle');},
      ()=>setStatus('error'),{enableHighAccuracy:true,timeout:15000,maximumAge:60000});
  };
  const list=here?(places.data||[]).map(p=>({...p,km:distanceKm(here,p)})).filter(p=>p.km<=RAIO_KM).sort((a,b)=>a.km-b.km):[];
  return <section id="lista" className="container-wide py-6 grid gap-4">
    <h2 className="text-2xl font-bold">Perto de você, até {RAIO_KM} km</h2>
    <p className="text-sm text-muted-foreground">Sua localização é usada só no seu aparelho para calcular a distância. Ela não é salva no Achei Aqui.</p>
    <Button type="button" className="h-12" disabled={status==='locating'} onClick={locate}>{status==='locating'?'Procurando você…':here?'Atualizar minha localização':'Usar minha localização'}</Button>
    {status==='error'&&<p role="alert" className="text-sm">Não consegui pegar sua localização. Ative o GPS, permita o acesso no navegador e tente de novo.</p>}
    {places.isError&&<p role="alert" className="text-sm">Não foi possível carregar os lugares. Tente novamente.</p>}
    {here&&places.data&&(list.length?<p className="text-sm font-semibold">{list.length} {list.length===1?'lugar encontrado':'lugares encontrados'}</p>:<p>Ainda não há nada cadastrado a até {RAIO_KM} km de você.</p>)}
    {list.map(p=>{const open=isOpenNow(p.horario);return <div key={p.id} className="admin-card">
      <strong>{p.nome}</strong>
      <p className="text-sm">{p.servico}</p>
      <p className="text-sm">{formatDistance(p.km)} em linha reta{p.bairro?` · ${p.bairro}`:''}{open!==null&&<span className={`font-bold ${open?'text-green-700':'text-red-700'}`}> · {open?'Aberto':'Fechado'}</span>}</p>
      <div className="flex flex-wrap gap-3 mt-3">
        {p.perfil?<Button asChild><Link to="/profissional/$id" params={{id:p.id}}>Ver e falar</Link></Button>:p.whatsapp&&<Button asChild><a href={whatsappUrl(p.whatsapp)} target="_blank" rel="noopener noreferrer">WhatsApp</a></Button>}
        <Button asChild variant="outline"><a href={`https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`} target="_blank" rel="noopener noreferrer">Como chegar</a></Button>
      </div>
    </div>;})}
  </section>;
}
