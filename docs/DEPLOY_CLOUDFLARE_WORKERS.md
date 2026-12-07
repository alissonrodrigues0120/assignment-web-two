# Deploy do frontend no Cloudflare Workers

O frontend é publicado como um **Worker com static assets** em:

```
https://caps-quixada.alissonrodriguesfernandes.workers.dev
```

O Worker se chama `caps-quixada` e a configuração está em [`apps/fed/wrangler.jsonc`](../apps/fed/wrangler.jsonc). A API continua local, exposta pelo [Cloudflare Tunnel](./CLOUDFLARE_TUNNEL.md).

## Configuração do Worker

```jsonc
{
  "name": "caps-quixada",
  "compatibility_date": "2026-12-07",
  "assets": {
    "directory": "./dist",
    "not_found_handling": "single-page-application"
  }
}
```

O `not_found_handling: "single-page-application"` faz o fallback das rotas para `index.html`, então `/login` e `/pacientes` funcionam ao recarregar a página.

## Deploy manual (mais rápido)

```bash
cd apps/fed
VITE_API_URL="https://adjacent-ink-damages-holidays.trycloudflare.com" \
  npm run build
npx wrangler deploy
```

Na primeira vez, o Wrangler pede login pelo navegador (`npx wrangler login`) e cria o Worker.

## Deploy automático pelo Git (Workers Builds)

No dashboard, em **Workers & Pages → caps-quixada → Settings → Build**:

| Campo | Valor |
|-------|-------|
| Root directory | `apps/fed` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |

Variáveis de build (**Settings → Variables and Secrets**):

| Variável | Valor |
|----------|-------|
| `VITE_API_URL` | URL atual do túnel |
| `NODE_VERSION` | `20` (opcional) |

Depois, todo push na `main` gera um novo deploy.

## Erro 404 / `error code: 1042`

Essa resposta aparece quando:

1. o Worker ainda não foi publicado (`npx wrangler deploy` não rodou), ou
2. a rota `workers.dev` está desativada.

Para ativar a rota: **Worker → Settings → Domains & Routes → workers.dev → Enable**.

Confira também se o nome do Worker no dashboard é exatamente `caps-quixada`.

## CORS do BFF

O `docker-compose.yml` já libera a origem:

```
CORS_ORIGIN=http://localhost:5173,https://caps-quixada.alissonrodriguesfernandes.workers.dev
```

Se o Worker usar outro domínio, adicione a URL no `.env` da raiz e recrie o BFF:

```bash
docker compose up -d --force-recreate bff
```

## Quando o túnel mudar

A URL do túnel é temporária. Ao reiniciar:

1. `docker compose logs -f cloudflared` para pegar a nova URL;
2. atualize `VITE_API_URL` no Worker (variável de build ou comando manual);
3. rode `npm run build && npx wrangler deploy` novamente.

## Checklist

- [ ] `npx wrangler deploy` executado com sucesso
- [ ] Rota `workers.dev` habilitada no Worker
- [ ] `VITE_API_URL` com a URL atual do túnel
- [ ] Túnel e BFF rodando (`docker compose ps`)
- [ ] Login testado em `https://caps-quixada.alissonrodriguesfernandes.workers.dev`
