import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// No GitHub Pages o site fica em /<nome-do-repo>/; localmente continua na raiz.
// Em repositórios de user page (owner.github.io) o base precisa ser "/".
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1];
const isUserPage = repo?.endsWith('.github.io');
const base =
  process.env.GITHUB_ACTIONS === 'true' && repo && !isUserPage ? `/${repo}/` : '/';

// Porta fixa: precisa bater com CORS_ORIGIN no .env do back.
export default defineConfig({
  base,
  plugins: [react()],
  server: { port: 5173, strictPort: true },
});
