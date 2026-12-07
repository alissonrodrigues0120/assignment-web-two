# Deploy do frontend no Cloudflare Pages

O Cloudflare Pages hospeda o FED (React + Vite) gratuitamente e aceita **repositório privado**. A API continua rodando localmente e é exposta pelo [Cloudflare Tunnel](./CLOUDFLARE_TUNNEL.md).

## 1. Conectar o repositório

1. Crie uma conta em <https://dash.cloudflare.com>.
2. Vá em **Workers & Pages → Create → Pages → Connect to Git**.
3. Autorize o GitHub e selecione o repositório `assignment-web-two`.
4. Use o nome de projeto `caps-quixada` (a URL será `https://caps-quixada.pages.dev`).
   - Se usar outro nome, ajuste o `CORS_ORIGIN` do BFF.

## 2. Configuração de build

| Campo | Valor |
|-------|-------|
| Framework preset | Vite |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | `apps/fed` |

Variáveis de ambiente (**Settings → Environment variables → Production**):

| Variável | Valor |
|----------|-------|
| `VITE_API_URL` | URL do túnel, ex.: `https://algo-aleatorio.trycloudflare.com` |
| `NODE_VERSION` | `20` (opcional) |

Clique em **Save and Deploy**.

## 3. Rotas da SPA

O arquivo `apps/fed/public/_redirects` faz o fallback de rotas para `index.html`:

```
/*    /index.html   200
```

Assim, abrir `/login` ou `/pacientes` diretamente não retorna 404.

## 4. CORS do BFF

O `docker-compose.yml` já libera as origens padrão:

```
CORS_ORIGIN=http://localhost:5173,https://caps-quixada.pages.dev,https://assignment-web-two.pages.dev
```

Se o nome do projeto no Cloudflare for outro, adicione a URL no `.env` da raiz e recrie o BFF:

```bash
docker compose up -d --force-recreate bff
```

## 5. Atualizações

- Todo push na branch `main` gera um novo deploy no Cloudflare Pages.
- Se o túnel reiniciar, a URL da API muda. Atualize `VITE_API_URL` no Cloudflare e refaça o deploy (**Deployments → Retry deployment**).
- Deploys de preview (outras branches) usam subdomínios diferentes e precisam ser adicionados ao CORS se forem testados.

## Deploy manual via CLI (opcional)

Sem conectar o Git, é possível publicar direto da máquina:

```bash
cd apps/fed
npm ci
VITE_API_URL="https://algo-aleatorio.trycloudflare.com" npm run build
npx wrangler pages deploy dist --project-name caps-quixada
```

Na primeira vez o Wrangler pede login pelo navegador.

## Checklist

- [ ] Projeto criado no Cloudflare Pages com root `apps/fed`
- [ ] `VITE_API_URL` configurada com a URL atual do túnel
- [ ] Túnel e BFF rodando (`docker compose ps`)
- [ ] `CORS_ORIGIN` contendo a URL `*.pages.dev` usada
- [ ] Login testado em `https://caps-quixada.pages.dev`
