import {Share2} from 'lucide-react';
import {toast} from 'sonner';
import {Button} from '@/components/ui/button';

/** Abre o compartilhamento do celular; onde não existe, copia o link. */
export function ShareButton({name}:{name:string}){
  async function share(){
    const url=window.location.href.split('#')[0]!;
    try{
      if(typeof navigator.share==='function'){await navigator.share({title:name,text:`Veja ${name} no Achei Aqui`,url});return;}
      await navigator.clipboard.writeText(url);toast.success('Link copiado.');
    }catch(e){if((e as Error).name!=='AbortError')toast.error('Não deu para compartilhar.');}
  }
  return <Button type="button" variant="outline" className="h-12 w-full mt-3" onClick={()=>{void share();}}><Share2/>Compartilhar</Button>;
}
