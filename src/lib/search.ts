const plain=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const ignored=new Set(['de','da','do','das','dos','e','em','na','no','para','um','uma']);

/** Palavras que o cliente usa como se fossem a mesma coisa. */
const same=[['conserto','manutencao','reparo']];

/** Todas as palavras da busca precisam aparecer, em qualquer ordem, no singular ou plural. */
export function matches(text:string,search:string):boolean{
  const target=plain(text);
  return plain(search).split(/\s+/).filter(w=>w&&!ignored.has(w)).map(w=>w.length>3&&w.endsWith('s')?w.slice(0,-1):w).every(w=>(same.find(g=>g.includes(w))||[w]).some(v=>target.includes(v)));
}
