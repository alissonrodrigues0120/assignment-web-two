# Cloudflare Quick Tunnel para o BFF

O frontend é publicado no Cloudflare Workers, mas o BFF continua rodando localmente. O **quick tunnel** do Cloudflare expõe a API por HTTPS sem conta e sem abrir portas no roteador.

> **Importante:** a URL gerada é temporária e muda toda vez que o túnel reinicia. Ela só funciona enquanto este computador e os containers estiverem ligados.

## 1. Subir banco + BFF

```bash
docker compose up -d postgres bff
```

Na primeira vez, popule o banco:

```bash
docker compose exec bff npm run prisma:seed
```

## 2. Subir o túnel

```bash
docker compose --profile tunnel up -d cloudflared
```

A URL pública aparece nos logs:

```bash
docker compose logs -f cloudflared
```

Procure uma linha parecida com:

```
https://algo-aleatorio.trycloudflare.com
```

Teste a API:

```bash
curl https://algo-aleatorio.trycloudflare.com/health
# {"status":"ok"}
```

## 3. Apontar o frontend para a API

No Worker `caps-quixada`, em **Settings → Variables and Secrets**, atualize `VITE_API_URL` com a URL do túnel e refaça o deploy (`npm run build && npx wrangler deploy` ou pelo Workers Builds).

A URL é embutida no build; não basta recarregar a página.

## CORS

O `docker-compose.yml` já libera a origem do Worker:

```
CORS_ORIGIN=http://localhost:5173,https://caps-quixada.alissonrodriguesfernandes.workers.dev
```

Para sobrescrever, edite o `.env` da raiz do projeto (não versionado):

```env
CORS_ORIGIN=http://localhost:5173,https://caps-quixada.alissonrodriguesfernandes.workers.dev
JWT_SECRET=uma-chave-forte-gerada-com-openssl-rand-hex-32
```

Depois recrie o BFF:

```bash
docker compose up -d --force-recreate bff
```

## Quando a URL mudar

Se o container do túnel reiniciar, a URL muda. Repita:

1. `docker compose logs -f cloudflared` para pegar a nova URL;
2. atualize `VITE_API_URL` no Worker;
3. rode `cd apps/fed && npm run build && npx wrangler deploy`.

## Segurança

- A URL do quick tunnel é pública. Troque o `JWT_SECRET` padrão antes de expor.
- Exponha somente o BFF (porta `3000`), nunca o PostgreSQL.
- O túnel é uma solução de demonstração; para um endereço fixo seria necessário um **named tunnel** com domínio próprio na Cloudflare.
