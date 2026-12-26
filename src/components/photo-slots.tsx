import {useEffect,useMemo} from 'react';
import {useQuery} from '@tanstack/react-query';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';
import {supabase} from '@/integrations/supabase/client';

/** Fotos escolhidas e ainda não salvas: File = nova, null = remover, ausente = sem mudança. */
export type Picked=Record<number,File|null|undefined>;
type Props={saved:string[];pathOf:(slot:number)=>string;picked:Picked;cover:number|undefined;busy:boolean;
  onPick:(slot:number,file:File|null)=>void;onCover:(slot:number)=>void};

export function PhotoSlots({saved,pathOf,picked,cover,busy,onPick,onCover}:Props){
  const links=useQuery({queryKey:['account','photos',...saved],enabled:saved.length>0,
    queryFn:async()=>(await supabase.storage.from('fotos-profissionais').createSignedUrls(saved,300)).data||[]});
  const local=useMemo(()=>Object.fromEntries(Object.entries(picked).flatMap(([slot,f])=>f?[[slot,URL.createObjectURL(f)]]:[])) as Record<string,string>,[picked]);
  useEffect(()=>()=>{Object.values(local).forEach(u=>URL.revokeObjectURL(u));},[local]);

  function choose(slot:number,file:File|undefined){
    if(!file)return;
    if(file.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type)){toast.error('Envie uma foto JPG, PNG ou WebP de até 5 MB.');return;}
    onPick(slot,file);
  }

  return <div className="grid gap-2">
    <strong className="text-xs">Fotos do negócio</strong>
    <p className="text-sm">Até 3 fotos (JPG, PNG ou WebP, até 5 MB). Escolha qual é a capa. Elas são enviadas quando você tocar no botão final.</p>
    <div className="photo-slots">{[1,2,3].map(slot=>{
      const url=picked[slot]?local[slot]:picked[slot]===null?undefined:links.data?.find(i=>i.path===pathOf(slot))?.signedUrl;
      const has=!!picked[slot]||(picked[slot]!==null&&saved.includes(pathOf(slot)));
      return <div key={slot} className="photo-slot">
        {url&&<img src={url} alt={`Foto ${slot}`}/>}
        <span className="text-sm font-bold">Foto {slot}{cover===slot?' · capa':''}</span>
        <label className="inline-flex min-h-12 items-center rounded-lg border px-4 text-sm font-semibold cursor-pointer focus-within:ring-2">
          {has?'Trocar foto':'Escolher foto'}
          <input className="sr-only" aria-label={`Escolher foto ${slot}`} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{choose(slot,e.target.files?.[0]);e.target.value='';}}/>
        </label>
        {has&&cover!==slot&&<Button type="button" variant="outline" disabled={busy} onClick={()=>onCover(slot)}>Usar como capa</Button>}
        {has&&<Button type="button" variant="ghost" disabled={busy} onClick={()=>onPick(slot,null)}>Remover</Button>}
      </div>;
    })}</div>
  </div>;
}
