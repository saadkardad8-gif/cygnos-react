// Installation du site comme application (PWA) : le navigateur propose l'installation une seule fois, on garde l'invitation pour un bouton.
type Invitation = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };
let invitation: Invitation | null = null;
const EVENEMENT = 'cygnos-installable';

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); invitation = e as Invitation; window.dispatchEvent(new Event(EVENEMENT)); });
  window.addEventListener('appinstalled', () => { invitation = null; window.dispatchEvent(new Event(EVENEMENT)); });
}

export const peutInstaller = () => invitation !== null;
export const surChangementInstall = (f: () => void) => { window.addEventListener(EVENEMENT, f); return () => window.removeEventListener(EVENEMENT, f); };
export async function installer(): Promise<boolean> {
  if (!invitation) return false;
  const i = invitation; invitation = null; window.dispatchEvent(new Event(EVENEMENT));
  await i.prompt();
  return (await i.userChoice).outcome === 'accepted';
}
