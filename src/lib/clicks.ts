import {supabase} from '@/integrations/supabase/client';

/** Código aleatório que só vale por um dia: serve para não contar a mesma pessoa duas vezes. */
export function dailyVisitor(day=new Date().toLocaleDateString('en-CA',{timeZone:'America/Fortaleza'})):string|null{
  try{
    if((navigator as {globalPrivacyControl?:boolean}).globalPrivacyControl)return null;
    const [savedDay,savedId]=(localStorage.getItem('achei-visita')||'').split('|');
    if(savedDay===day&&savedId)return savedId;
    const id=crypto.randomUUID();localStorage.setItem('achei-visita',`${day}|${id}`);return id;
  }catch{return null;}
}

export function registerClick(profissional_id:string,tipo:'whatsapp'|'instagram'){
  void supabase.from('cliques').insert({profissional_id,tipo,visitante:dailyVisitor()}).then(()=>{});
}
