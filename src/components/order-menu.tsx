import {useState} from 'react';
import {ShoppingBag,UtensilsCrossed} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {registerClick} from '@/lib/clicks';
import {whatsappUrl} from '@/lib/directory-rules';
import {money,total,orderMessage,type CartLine,type Menu} from '@/lib/menu';
import {pixCode} from '@/lib/pix';
import {toast} from 'sonner';

function Builder({data,add}:{data:NonNullable<Menu['montar']>;add:(l:CartLine)=>void}){
  const [size,setSize]=useState(0);
  const [picked,setPicked]=useState<string[]>([]);
  const chosen=data.grupos.flatMap((g,i)=>g.opcoes.filter((_,j)=>picked.includes(`${i}-${j}`)));
  const value=(data.tamanhos[size]?.preco||0)+chosen.reduce((s,o)=>s+o.preco,0);
  return <div className="rounded-lg border p-4 space-y-3">
    <h3 className="font-bold text-lg">{data.titulo}</h3>
    <p className="text-sm font-semibold">Escolha o tamanho</p>
    {data.tamanhos.map((t,i)=><label key={i} className="flex items-center gap-2"><input type="radio" name="tamanho" checked={size===i} onChange={()=>setSize(i)}/><span className="flex-1">{t.nome}</span>{money(t.preco)}</label>)}
    {data.grupos.map((g,i)=>{const count=picked.filter(k=>k.startsWith(`${i}-`)).length;return <div key={i} className="space-y-1">
      <p className="text-sm font-semibold">{g.nome} (até {g.max})</p>
      {g.opcoes.map((o,j)=>{const key=`${i}-${j}`,on=picked.includes(key);return <label key={key} className="flex items-center gap-2"><input type="checkbox" checked={on} disabled={!on&&count>=g.max} onChange={()=>setPicked(p=>on?p.filter(k=>k!==key):[...p,key])}/><span className="flex-1">{o.nome}</span>{o.preco>0&&`+ ${money(o.preco)}`}</label>;})}
    </div>;})}
    <Button type="button" className="w-full" onClick={()=>{add({nome:`${data.titulo} ${data.tamanhos[size]!.nome}`,detalhe:chosen.map(o=>o.nome).join(', '),preco:Math.round(value*100)/100,qtd:1});setPicked([]);}}>Adicionar ao carrinho · {money(value)}</Button>
  </div>;
}

function PixBox({pix,city,amount,noFee}:{pix:NonNullable<Menu['pix']>;city:string;amount:number;noFee:boolean}){
  const code=pixCode(pix.chave,pix.titular,city,amount);
  return <div className="rounded-lg border p-3 space-y-2">
    <p className="font-semibold">Pague {money(amount)} direto para {pix.titular}</p>
    {noFee&&<p className="text-sm">Esse valor não inclui a entrega. Combine a taxa com a loja antes de pagar.</p>}
    <Button type="button" variant="outline" className="w-full" onClick={()=>{void navigator.clipboard.writeText(code).then(()=>toast.success('Código copiado. Cole no app do seu banco, em Pix copia e cola.'),()=>toast.error('Não deu para copiar. Selecione o código abaixo.'));}}>Copiar código Pix</Button>
    <Input readOnly aria-label="Pix copia e cola" value={code} onFocus={e=>e.target.select()}/>
    <p className="text-sm">Confira o nome no banco antes de confirmar. Depois envie o pedido e o comprovante pelo WhatsApp.</p>
  </div>;
}

/** Cardápio, carrinho e envio do pedido para o WhatsApp da loja. Nada é pago no site. */
export function OrderMenu({id,store,city,whatsapp,menu}:{id:string;store:string;city:string;whatsapp:string;menu:Menu}){
  const [payment,setPayment]=useState('Pix');
  const [cart,setCart]=useState<CartLine[]>([]);
  const [delivery,setDelivery]=useState(true);
  const fee=delivery?menu.entrega||0:0;
  const add=(line:CartLine)=>setCart(c=>{const i=c.findIndex(l=>l.nome===line.nome&&l.detalhe===line.detalhe);return i<0?[...c,line]:c.map((l,j)=>j===i?{...l,qtd:l.qtd+1}:l);});
  const step=(i:number,n:number)=>setCart(c=>c.map((l,j)=>j===i?{...l,qtd:l.qtd+n}:l).filter(l=>l.qtd>0));
  return <section className="mt-8 space-y-4">
    <h2 className="text-2xl font-bold">Cardápio</h2>
    {menu.montar&&<Builder data={menu.montar} add={add}/>}
    <div className="menu-grid">{menu.itens.map((item,i)=>{const qtd=cart.find(l=>l.nome===item.nome&&!l.detalhe)?.qtd;return <article key={i} className="menu-card">
      <div className="menu-photo">{item.foto?<img src={item.foto} alt={item.nome} loading="lazy"/>:<UtensilsCrossed size={34}/>}{qtd&&<span>{qtd}</span>}</div>
      <strong>{item.nome}</strong>{item.descricao&&<p>{item.descricao}</p>}<b>{money(item.preco)}</b>
      <Button type="button" className="w-full" onClick={()=>add({nome:item.nome,detalhe:'',preco:item.preco,qtd:1})}>Adicionar</Button>
    </article>;})}</div>
    {cart.length>0&&<a href="#carrinho" className="cart-bar"><ShoppingBag size={20}/><span>Ver carrinho · {cart.reduce((n,l)=>n+l.qtd,0)}</span><strong>{money(total(cart,fee))}</strong></a>}
    {cart.length>0&&<form id="carrinho" className="scroll-mt-4 rounded-lg border p-4 space-y-3" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);const get=(k:string)=>String(f.get(k)||'').trim();
      const text=orderMessage(store,cart,{nome:get('nome'),entrega:delivery,endereco:get('endereco'),pagamento:get('pagamento'),obs:get('obs')},fee);
      registerClick(id,'whatsapp');
      window.open(`${whatsappUrl(whatsapp)}?text=${encodeURIComponent(text)}`,'_blank','noopener');}}>
      <h3 className="font-bold text-lg">Seu carrinho</h3>
      {cart.map((l,i)=><div key={i} className="flex items-center gap-2">
        <div className="flex-1"><strong>{l.nome}</strong>{l.detalhe&&<p className="text-sm">{l.detalhe}</p>}<p className="text-sm">{money(l.preco*l.qtd)}</p></div>
        <Button type="button" variant="outline" size="sm" aria-label="Tirar um" onClick={()=>step(i,-1)}>−</Button>{l.qtd}<Button type="button" variant="outline" size="sm" aria-label="Colocar mais um" onClick={()=>step(i,1)}>+</Button>
      </div>)}
      <div className="flex gap-4"><label className="flex items-center gap-2"><input type="radio" checked={delivery} onChange={()=>setDelivery(true)}/>Entrega</label><label className="flex items-center gap-2"><input type="radio" checked={!delivery} onChange={()=>setDelivery(false)}/>Retirar no local</label></div>
      <Input name="nome" required maxLength={60} placeholder="Seu nome"/>
      {delivery&&<Input name="endereco" required maxLength={200} placeholder="Rua, número, bairro e ponto de referência"/>}
      <label className="block">Pagamento <select name="pagamento" value={payment} onChange={e=>setPayment(e.target.value)} className="rounded-md border bg-background p-2"><option>Pix</option><option>Dinheiro</option><option>Cartão</option></select></label>
      <Input name="obs" maxLength={200} placeholder="Observação (troco, sem cebola...)"/>
      <p className="font-bold">Total: {money(total(cart,fee))}{delivery&&!menu.entrega&&' + entrega a combinar'}</p>
      {payment==='Pix'&&menu.pix&&<PixBox pix={menu.pix} city={city} amount={total(cart,fee)} noFee={delivery&&!menu.entrega}/>}
      <Button type="submit" className="w-full h-12">Enviar pedido pelo WhatsApp</Button>
    </form>}
  </section>;
}
