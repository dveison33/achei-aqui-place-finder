import { Link, useLocation } from '@tanstack/react-router';
import { Home, Search, CirclePlus, UserRound } from 'lucide-react';
import { useSession } from '@/lib/session-context';

export function MobileNavigation() {
  const session = useSession();
  const location = useLocation();
  return <nav className="mobile-navigation" aria-label="Navegação do aplicativo">
    <Link to="/" className={location.pathname === "/" && !location.hash ? "nav-selected" : ""}><Home size={23}/><span>Início</span></Link>
    <Link to="/" hash="buscar" className={location.pathname === "/" && location.hash ? "nav-selected" : ""}><Search size={23}/><span>Buscar</span></Link>
    <Link to={session ? '/meu-cadastro' : '/auth'} search={session ? {} : { modo: 'cadastro' }}><CirclePlus size={23}/><span>Cadastrar</span></Link>
    <Link to={session ? '/meu-cadastro' : '/auth'}><UserRound size={23}/><span>Minha conta</span></Link>
  </nav>;
}

export function InstallInstructions() {
  return <details className="install-instructions container-wide"><summary>Adicionar à tela inicial</summary><p>No Android, abra o menu do navegador e escolha “Instalar aplicativo” ou “Adicionar à tela inicial”. No iPhone, abra no Safari, toque em Compartilhar e escolha “Adicionar à Tela de Início”.</p><p>Abra o endereço do site diretamente no navegador; a opção pode não aparecer dentro da prévia. O Achei Aqui precisa de internet e não guarda dados privados para uso offline.</p></details>;
}