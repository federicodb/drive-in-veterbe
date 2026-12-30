// Vite: porta di sviluppo 5173, raggiungibile anche dal telefono sulla stessa rete; pacchetto per browser recenti.
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    target: 'esnext'
  },
  server: {
    host: true,
    watch: { ignored: ['**/tools/**', '**/docs/**', '**/inbox/**'] },   // le prove scrivono in tools/out: senza questo il gioco aperto si ricaricherebbe
    port: 5173
  }
});
