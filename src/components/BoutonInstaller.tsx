import { useEffect, useState } from 'react';
import { installer, peutInstaller, surChangementInstall } from '@/lib/installer';

/** N'apparaît que si le navigateur propose d'installer le site comme application. */
export default function BoutonInstaller() {
  const [ok, setOk] = useState(peutInstaller());
  useEffect(() => { setOk(peutInstaller()); return surChangementInstall(() => setOk(peutInstaller())); }, []);
  if (!ok) return null;
  return <button type="button" className="btn btn-ligne btn-sm bouton-installer" onClick={() => void installer()}>Installer l’application</button>;
}
