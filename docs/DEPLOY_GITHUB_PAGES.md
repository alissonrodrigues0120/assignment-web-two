# Deploy do FED no GitHub Pages

O GitHub Pages hospeda apenas arquivos estáticos, então **somente o FED** (frontend) é publicado lá. O **BFF** (API + PostgreSQL) precisa estar hospedado em outro serviço e acessível publicamente.

O deploy é automático: a cada push na branch `main`, o workflow [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) compila `apps/fed` e publica o resultado.

## Configuração única no GitHub

1. **Ativar o Pages**
   - Vá em **Settings → Pages**.
   - Em **Build and deployment → Source**, selecione **GitHub Actions**.

2. **Definir a URL pública do BFF**
   - Vá em **Settings → Secrets and variables → Actions → Variables**.
   - Crie a Repository Variable `VITE_API_URL` com a URL pública do BFF (ex.: `https://api.seu-dominio.com`).
   - Sem essa variável o build usa `http://localhost:3000` e o login não funciona no Pages.

3. **Garantir a permissão do token**
   - Em **Settings → Actions → General → Workflow permissions**, marque **Read and write permissions** (o deploy usa `id-token: write`).

## URL do site

Com o repositório `assignment-web-two`, o site fica em:

```
https://alissonrodrigues0120.github.io/assignment-web-two/
```

O `base` do Vite e o `basename` do React Router são ajustados automaticamente em `apps/fed/vite.config.ts` e `apps/fed/src/App.tsx`.

## Rotas / SPA

O workflow copia `dist/index.html` para `dist/404.html`, o que permite abrir rotas diretas (ex.: `/login`) sem erro 404 do Pages.

## Deploy manual

Em **Actions → Deploy no GitHub Pages → Run workflow** é possível disparar o deploy sem fazer push.

## Ajuste no BFF

O BFF precisa aceitar a origem do Pages no CORS. Configure no `.env` do BFF:

```
CORS_ORIGIN=https://alissonrodrigues0120.github.io
```
