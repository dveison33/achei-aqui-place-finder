const plain=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const ignored=new Set(['de','da','do','das','dos','e','em','na','no','para','um','uma']);

/** Palavras que o cliente usa como se fossem a mesma coisa. */
const same=[['conserto','manutencao','reparo']];

/** Todas as palavras da busca precisam aparecer, em qualquer ordem, no singular ou plural. */
export function matches(text:string,search:string):boolean{
  const target=plain(text);
  return plain(search).split(/\s+/).filter(w=>w&&!ignored.has(w)).map(w=>w.length>3&&w.endsWith('s')?w.slice(0,-1):w).every(w=>(same.find(g=>g.includes(w))||[w]).some(v=>target.includes(v)));
}

/** Produtos, marcas e modelos que levam às lojas de celulares e acessórios. */
const phoneWords=/\b(celula|celular|celulares|smartphone|telefone|iphone|ipad|apple|xiaomi|redmi|poco|samsung|galaxy|motorola|realme|infinix|oppo|fones?|caixinhas?|caixa de som|carregador(es)?|cabos? usb|peliculas?|capinhas?|smartwatch|power ?bank|airpods|note ?\d{1,2}|moto ?[ge] ?\d{0,3})\b/;
const repairWords=/\b(conserto|consertar|manutencao|reparo|tela quebrada|trocar tela|troca de tela)\b/;

/** Busca do guia: palavras do anúncio ou, para produto de celular, a loja (ou a assistência, se pedir conserto). */
export function matchesAd(text:string,search:string):boolean{
  if(matches(text,search))return true;
  const query=plain(search), ad=plain(text);
  if(!phoneWords.test(query))return false;
  if(repairWords.test(query))return /(conserto|manutencao|reparo|assistencia)[^,]*celular/.test(ad);
  return /celulares e acessorios|venda de (celular|acessorio)|loja de celular/.test(ad);
}
