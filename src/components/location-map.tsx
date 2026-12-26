import {useEffect,useRef,useState} from 'react';
import {Button} from '@/components/ui/button';

// Leaflet vem da CDN para não exigir um pacote novo no projeto.
const CDN='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4';
const CRATEUS:[number,number]=[-5.1783,-40.6775];
export type Point={latitude:number;longitude:number};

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
  const pick=useRef(onPick);pick.current=onPick;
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

  function here(){
    setError('');
    if(!navigator.geolocation){setError('Este aparelho não informa a localização. Toque no mapa.');return;}
    navigator.geolocation.getCurrentPosition(
      p=>pick.current?.({latitude:p.coords.latitude,longitude:p.coords.longitude}),
      ()=>setError('Não foi possível obter sua localização. Libere a permissão ou toque no mapa.'),
      {enableHighAccuracy:true,timeout:15000});
  }

  return <div className="grid gap-3">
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
