import { defineConfig, loadEnv, type ProxyOptions } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig(({ mode }) => {
  // API_URL : adresse du serveur du club. Sans elle, le site fonctionne en mode démonstration (pas d'administration).
  const cible = loadEnv(mode, process.cwd(), '').API_URL?.replace(/\/+$/, '');
  const proxy: Record<string, ProxyOptions> | undefined = cible ? {
    '/api': {
      target: cible, changeOrigin: true, secure: true,
      // Le serveur n'accepte les écritures que si l'origine est la sienne (protection CSRF) : on l'aligne sur sa propre adresse.
      configure: p => p.on('proxyReq', req => { if (req.getHeader('origin')) req.setHeader('origin', cible); })
    }
  } : undefined;
  return {
    // BASE : sous-dossier de publication (GitHub Pages : /cygnos-react/). Par défaut le site est à la racine.
    base: process.env.BASE ?? '/',
    plugins: [react()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    css: { preprocessorOptions: { scss: { quietDeps: true, silenceDeprecations: ['import', 'global-builtin', 'color-functions', 'mixed-decls', 'if-function'] } } },
    server: { proxy }, preview: { proxy },
    build: { chunkSizeWarningLimit: 900 }
  };
});
