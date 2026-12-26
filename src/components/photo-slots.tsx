import {useQuery} from '@tanstack/react-query';
import {Button} from '@/components/ui/button';
import {supabase} from '@/integrations/supabase/client';

type Props={userId:string;professional:{id:string;fotos:string[]}|null|undefined;busy:boolean;
  onFile:(file:File|undefined,slot:number)=>void;onRemove:(slot:number)=>void;onCover:(path:string)=>void};

export function PhotoSlots({userId,professional:p,busy,onFile,onRemove,onCover}:Props){
  const fotos=p?.fotos||[];
  const previews=useQuery({queryKey:['account','photos',...fotos],enabled:fotos.length>0,
    queryFn:async()=>(await supabase.storage.from('fotos-profissionais').createSignedUrls(fotos,300)).data||[]});
  return <section className="mt-8">
    <h2 className="text-xl font-bold mb-2">Fotos do seu trabalho</h2>
    <p className="text-sm">Até 3 fotos (JPG, PNG ou WebP, até 5 MB). Você escolhe qual é a capa. {!p&&'Salve seu cadastro para liberar o envio.'}</p>
    {p&&<div className="photo-slots">{[1,2,3].map(slot=>{
      const path=`${userId}/${p.id}/${slot}`;const exists=fotos.includes(path);const isCover=fotos[0]===path;
      const url=previews.data?.find(i=>i.path===path)?.signedUrl;
      return <div key={slot} className="photo-slot">
        {url&&<img src={url} alt={`Foto ${slot}`}/>}
        <strong className="text-sm">Foto {slot}{isCover?' · capa':''}</strong>
        <label className="inline-flex min-h-12 items-center rounded-lg border px-4 text-sm font-semibold cursor-pointer focus-within:ring-2">
          {exists?'Trocar foto':'Escolher foto'}
          <input className="sr-only" aria-label={`Enviar foto ${slot}`} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{onFile(e.target.files?.[0],slot);e.target.value='';}}/>
        </label>
        {exists&&!isCover&&<Button variant="outline" disabled={busy} onClick={()=>onCover(path)}>Usar como capa</Button>}
        {exists&&<Button variant="ghost" disabled={busy} onClick={()=>onRemove(slot)}>Remover</Button>}
      </div>;
    })}</div>}
  </section>;
}
