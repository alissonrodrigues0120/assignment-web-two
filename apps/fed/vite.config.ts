import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Cloudflare Pages serve o site na raiz. O VITE_BASE permite sobrescrever
// caso o frontend seja publicado em um subdiretório.
const base = process.env.VITE_BASE ?? '/';

// Porta fixa: precisa bater com CORS_ORIGIN no .env do back.
export default defineConfig({
  base,
  plugins: [react()],
  server: { port: 5173, strictPort: true },
});
