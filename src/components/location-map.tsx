import {useEffect,useRef,useState} from 'react';
import {Button} from '@/components/ui/button';

// Leaflet vem da CDN para não exigir um pacote novo no projeto.
const CDN='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4';
const CRATEUS:[number,number]=[-5.1783,-40.6775];
export type Point={latitude:number;longitude:number};
// Retângulo aproximado do município de Crateús. Ajustar quando o guia abrir outras cidades.
const AREA={south:-5.75,north:-4.8,west:-41.3,east:-40.3};
const inside=(p:Point)=>p.latitude>=AREA.south&&p.latitude<=AREA.north&&p.longitude>=AREA.west&&p.longitude<=AREA.east;
type Found={place_id:number;display_name:string;lat:string;lon:string};

let loading:Promise<any>|null=null;
function loadLeaflet(){
  const w=window as any;
  if(w.L)return Promise.resolve(w.L);
  loading??=new Promise((resolve,reject)=>{
    const css=document.createElement('link');css.rel='stylesheet';css.href=`${CDN}/leaflet.min.css`;document.head.appendChild(css);
    const js=document.createElement('script');js.src=`${CDN}/leaflet.min.js`;
    js.onload=()=>resolve(w.L);js.onerror=()=>{loading=null;js.remove();reject(new Error('mapa'));};
    document.head.appendChild(js);
  });
  return loading;
}

/** Com onPick, o usuário marca o local; sem ele, o mapa apenas mostra o ponto. */
export function LocationMap({value,onPick}:{value:Point|null;onPick?:(p:Point)=>void}){
  const box=useRef<HTMLDivElement>(null);
  const map=useRef<any>(null);
  const marker=useRef<any>(null);
  const pick=useRef(onPick);
  const [text,setText]=useState('');
  const [found,setFound]=useState<Found[]>([]);
  const [searching,setSearching]=useState(false);
  const [ready,setReady]=useState(false);
  const [error,setError]=useState('');

  useEffect(()=>{
    let gone=false;
    loadLeaflet().then(L=>{
      if(gone||!box.current)return;
      map.current=L.map(box.current,{scrollWheelZoom:false}).setView(CRATEUS,14);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map.current);
      map.current.on('click',(e:any)=>pick.current?.({latitude:e.latlng.lat,longitude:e.latlng.lng}));
      setReady(true);
    }).catch(()=>setError('Não foi possível carregar o mapa. Confira a internet e atualize a página.'));
    return ()=>{gone=true;map.current?.remove();map.current=null;marker.current=null;};
  },[]);

  useEffect(()=>{
    const L=(window as any).L;
    if(!ready||!value||!map.current)return;
    const at:[number,number]=[value.latitude,value.longitude];
    if(marker.current)marker.current.setLatLng(at);
    else marker.current=L.circleMarker(at,{radius:11,color:'#fff',weight:3,fillColor:'#d9480f',fillOpacity:1}).addTo(map.current);
    map.current.setView(at,Math.max(map.current.getZoom(),16));
  },[ready,value?.latitude,value?.longitude]);

  // Só aceita pontos dentro de Crateús, venham do toque, do GPS ou da busca.
  pick.current=onPick&&((p:Point)=>{
    if(!inside(p)){setError('Este local fica fora de Crateús. Escolha um ponto na cidade.');return;}
    setError('');onPick(p);
  });

  async function search(){
    if(text.trim().length<3){setError('Digite o nome da rua ou do lugar.');return;}
    setError('');setFound([]);setSearching(true);
    try{
      const q=new URLSearchParams({format:'jsonv2',limit:'5',countrycodes:'br','accept-language':'pt-BR',bounded:'1',viewbox:`${AREA.west},${AREA.north},${AREA.east},${AREA.south}`,q:text.trim()});
      const r=await fetch(`https://nominatim.openstreetmap.org/search?${q}`);
      if(!r.ok)throw new Error('busca');
      const list:Found[]=await r.json();
      setFound(list);
      if(!list.length)setError('Não encontrei em Crateús. Tente só o nome da rua, ou toque no mapa.');
    }catch{setError('A busca não respondeu. Tente de novo ou toque no mapa.');}
    finally{setSearching(false);}
  }

  function here(){
    setError('');
    if(!navigator.geolocation){setError('Este aparelho não informa a localização. Toque no mapa.');return;}
    navigator.geolocation.getCurrentPosition(
      p=>pick.current?.({latitude:p.coords.latitude,longitude:p.coords.longitude}),
      ()=>setError('Não foi possível obter sua localização. Libere a permissão ou toque no mapa.'),
      {enableHighAccuracy:true,timeout:15000});
  }

  return <div className="grid gap-3">
    {onPick&&<div className="grid gap-2">
      <div className="flex gap-2">
        <input value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void search();}}} aria-label="Buscar endereço em Crateús" placeholder="Digite a rua ou o lugar" maxLength={120} className="min-w-0 flex-1 rounded-md border px-3 text-base"/>
        <Button type="button" disabled={searching} onClick={()=>void search()}>{searching?'Buscando…':'Buscar'}</Button>
      </div>
      {found.map(f=><Button key={f.place_id} type="button" variant="outline" className="h-auto justify-start whitespace-normal py-2 text-left" onClick={()=>{pick.current?.({latitude:Number(f.lat),longitude:Number(f.lon)});setFound([]);}}>{f.display_name}</Button>)}
    </div>}
    {onPick&&<Button type="button" variant="outline" onClick={here}>Usar minha localização atual</Button>}
    <div ref={box} aria-label="Mapa do local" style={{height:280,borderRadius:12,overflow:'hidden',isolation:'isolate'}}/>
    {error&&<p role="alert" className="text-sm">{error}</p>}
  </div>;
}

/** Nome do bairro a partir do ponto; se o mapa não souber, fica vazio. */
export async function neighborhoodAt(p:Point):Promise<string>{
  try{
    const r=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&accept-language=pt-BR&lat=${p.latitude}&lon=${p.longitude}`);
    const a=(await r.json()).address||{};
    return String(a.suburb||a.neighbourhood||a.quarter||a.village||'').slice(0,100);
  }catch{return '';}
}
