import { useEffect, useState, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { Link, useLocation } from '@tanstack/react-router';
import { Home, Tag, Briefcase, CirclePlus, UserRound } from 'lucide-react';
import { useSession } from '@/lib/session-context';

export function MobileNavigation() {
  const session = useSession();
  const location = useLocation();
  return <nav className="mobile-navigation" aria-label="Navegação do aplicativo">
    <Link to="/" className={location.pathname === "/" && !location.hash ? "nav-selected" : ""}><Home size={23}/><span>Início</span></Link>
    <Link to="/" hash="promocoes" className={location.pathname === "/" && location.hash === "promocoes" ? "nav-selected" : ""}><Tag size={23}/><span>Promoções</span></Link>
    <Link to="/" hash="lista" search={{categoria:'vagas'}} className={location.pathname === "/" && location.hash === "lista" ? "nav-selected" : ""}><Briefcase size={23}/><span>Vagas</span></Link>
    <Link to={session ? '/meu-cadastro' : '/auth'} search={session ? {} : { modo: 'cadastro' }}><CirclePlus size={23}/><span>Cadastrar</span></Link>
    <Link to={session ? '/meu-cadastro' : '/auth'}><UserRound size={23}/><span>Minha conta</span></Link>
  </nav>;
}

type InstallEvent = Event & { prompt: () => Promise<void> };
let installEvent: InstallEvent | null = null;
const listeners = new Set<() => void>();
const notify = (event: InstallEvent | null) => { installEvent = event; listeners.forEach(l => l()); };
// O aviso do navegador pode chegar antes de a tela montar, por isso é guardado aqui.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); notify(e as InstallEvent); });
  window.addEventListener('appinstalled', () => notify(null));
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export function InstallInstructions() {
  const event = useSyncExternalStore(subscribe, () => installEvent, () => null);
  const [iphone, setIphone] = useState(false);
  const [hint, setHint] = useState(false);
  useEffect(() => {
    const installed = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone;
    setIphone(!installed && /iphone|ipad|ipod/i.test(navigator.userAgent));
  }, []);
  if (!event && !iphone) return null;
  async function install() {
    if (!event) { setHint(true); return; }
    await event.prompt();
    notify(null);
  }
  return <div className="install-instructions container-wide">
    <Button variant="outline" onClick={install}>Adicionar à tela inicial</Button>
    {hint && <p role="status">No iPhone: toque em Compartilhar e depois em “Adicionar à Tela de Início”.</p>}
  </div>;
}
