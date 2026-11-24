import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Porta fixa: precisa bater com CORS_ORIGIN no .env do back.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
});
