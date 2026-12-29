/** Subcategorias: [texto do quadro, texto gravado no cadastro]. */
const same=(...names:string[]):[string,string][]=>names.map(n=>[n,n]);
export const subcategories:Record<string,[string,string][]>={
  'comida':same('Açaí','Padaria','Hambúrguer','Pizza','Espetinho','Marmita','Lanches','Salgados','Doces e bolos','Sorvete','Pastel','Restaurante','Bebidas','Cozinheira'),
  'casa-e-obra':same('Eletricista','Pedreiro','Encanador','Pintor','Gesseiro','Montador de móveis','Móveis planejados','Serralheiro','Energia solar','Diarista','Mecânico'),
  'lojas':same('Celulares e acessórios','Motos','Carros','Peças e oficina','Móveis','Material de construção','Cosméticos','Mercadinho','Frutaria'),
  'roupas':same('Moda fitness','Moda praia','Moda kids','Moda masculina','Moda feminina'),
  'calcados':same('Tênis masculino','Tênis feminino','Tênis para corrida','Sapatos masculinos','Sapatos femininos','Sandálias femininas','Havaianas'),
  'beleza':same('Barbearia','Salão de beleza','Maquiadora','Designer de sobrancelhas','Manicure'),
  'saude':same('Pediatra','Ginecologista','Dentista','Ótica','Clínica de exames','Farmácia'),
  'transporte':same('Moto táxi','Táxi','Guincho'),
  'funeraria':same('Funerária','Plano funerário'),
  'pets':same('Pet shop','Veterinário','Banho e tosa'),
  'midia':same('Fotografia','Social mídia','Editor de vídeo','Gestor de tráfego','Canal de divulgação'),
  'academia':same('Academia','Personal trainer','Crossfit','Aulas de dança','Artes marciais','Quadra de beach tennis','Quadra de futevôlei'),
  'festas':same('Decoração','Bolos e doces para festa','Som e iluminação','Fotógrafo','Buffet','Aluguel de brinquedos'),
  'aulas':same('Reforço escolar','Idiomas','Música','Informática','Cursos profissionalizantes'),
  'advogado-contador':same('Advogado trabalhista','Advogado previdenciário (INSS)','Advogado de família','Advogado civil','Advogado criminal'),
  'contador':same('Contador','Abertura de MEI','Imposto de renda','Contabilidade para empresas'),
  'sucata':same('Sucata'),
  'hotel':same('Hotel','Pousada'),
  'ar-condicionado':[['Comprar ar-condicionado','Venda de ar-condicionado'],['Instalação','Instalação de ar-condicionado'],['Manutenção','Manutenção de ar-condicionado']],
  'conserto-de-eletronicos':[['Notebook','Conserto de notebook'],['Tablet','Conserto de tablet'],['TV','Conserto de TV'],['Celular','Conserto de celular'],['Micro-ondas','Conserto de micro-ondas'],['Geladeira','Conserto de geladeira']],
};
