import {Link,useHydrated} from '@tanstack/react-router';
import {ArrowRight,MapPin,MessageCircle,Star} from 'lucide-react';
import {registerClick} from '@/lib/clicks';
import {whatsappUrl} from '@/lib/directory-rules';
import {isOpenNow} from '@/lib/hours';

const initials=(nome:string)=>nome.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const color=(nome:string)=>`cat-c${[...nome].reduce((n,c)=>n+c.charCodeAt(0),0)%7}`;

export type CardData={id?:string;nome:string;categoria?:string|undefined;bairro?:string|undefined;descricao?:string|undefined;horario?:string|undefined;whatsapp?:string|undefined;capa?:string|null|undefined;destaque?:boolean|undefined;nota?:number|null|undefined;avaliacoes?:number|undefined};

/** Sem id é um exemplo: nome inventado, sem contato e com a etiqueta "Exemplo". */
export function BusinessCard({p}:{p:CardData}){
  const hydrated=useHydrated();const open=hydrated&&p.horario?isOpenNow(p.horario):null;
  return <article className={`biz-card ${p.destaque?'featured':''}`}>
    <div className="biz-head">
      {p.capa?<img className="biz-avatar" src={p.capa} alt="" loading="lazy"/>:<span className={`biz-avatar ${color(p.nome)}`}>{initials(p.nome)}</span>}
      <div>
        <h3>{p.nome}</h3>
        <p className="biz-stars">{p.nota==null?'Novo':<><Star size={15} className="fill-current text-amber-500"/> {p.nota.toFixed(1).replace('.',',')} ({p.avaliacoes})</>}</p>
        <p className="biz-meta">{p.categoria}{p.bairro&&<> · <MapPin size={12}/> {p.bairro}</>}</p>
        <p className="biz-tags">{open!==null&&<span className={open?'tag-open':'tag-closed'}>● {open?'Aberto agora':'Fechado'}</span>}{p.destaque&&<span className="tag-sun">★ Destaque</span>}{!p.id&&<span className="tag-example">Exemplo</span>}</p>
      </div>
    </div>
    {p.descricao&&<p className="biz-text">{p.descricao}</p>}
    {p.id&&<div className="biz-actions">{p.whatsapp&&<a className="btn-whats" href={whatsappUrl(p.whatsapp)} target="_blank" rel="noopener noreferrer" onClick={()=>registerClick(p.id!,'whatsapp')}><MessageCircle size={18}/> WhatsApp</a>}<Link className="btn-more" to="/profissional/$id" params={{id:p.id}} aria-label={`Ver perfil de ${p.nome}`}>Ver perfil <ArrowRight size={16}/></Link></div>}
  </article>;
}

export type PromoData={id?:string;nome:string;bairro?:string|undefined;texto:string;preco:string;antes?:string|undefined;whatsapp?:string|undefined};

export function PromoCard({x}:{x:PromoData}){
  return <article className="biz-card featured">
    <p className="biz-tags"><span className="tag-sun">% Promoção do dia</span>{!x.id&&<span className="tag-example">Exemplo</span>}</p>
    <p className="promo-shop">{x.nome}{x.bairro&&` · ${x.bairro}`}</p>
    <h3>{x.texto}</h3>
    {x.preco&&<p className="promo-price">{x.preco}{x.antes&&<s>{x.antes}</s>}</p>}
    {x.id&&<div className="biz-actions">{x.whatsapp&&<a className="btn-whats" href={whatsappUrl(x.whatsapp)} target="_blank" rel="noopener noreferrer" onClick={()=>registerClick(x.id!,'whatsapp')}><MessageCircle size={18}/> Quero essa oferta</a>}<Link className="btn-more" to="/profissional/$id" params={{id:x.id}}>Ver perfil</Link></div>}
  </article>;
}
