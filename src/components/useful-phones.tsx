import {Link} from '@tanstack/react-router';
import {Button} from '@/components/ui/button';

const phones=[['SAMU (ambulância)','192'],['Bombeiros','193'],['Polícia Militar','190'],['Polícia Civil','197'],['Central da Mulher','180'],['Disque Direitos Humanos','100'],['Defesa Civil','199'],['CVV (apoio emocional)','188']] as const;

export function UsefulPhones(){
  return <section id="lista" className="container-wide listings-section scroll-mt-20">
    <div className="section-heading"><div><h2>Telefones úteis</h2><p className="section-description">Toque no número para ligar.</p></div><Button asChild variant="outline"><Link to="/">Voltar</Link></Button></div>
    <div className="grid gap-2 sm:grid-cols-2">{phones.map(([name,number])=><a key={number} href={`tel:${number}`} className="admin-card flex items-center justify-between gap-3"><span>{name}</span><strong className="text-xl text-primary">{number}</strong></a>)}</div>
  </section>;
}
