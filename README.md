# CAPS Quixadá — Sistema de Gestão

Sistema de gestão para o Centro de Atenção Psicossocial de Quixadá, desenvolvido como projeto da disciplina de Web 2.

## Arquitetura

```
apps/
├── bff/   # Backend for Frontend — API REST (Node.js + Express + Prisma + PostgreSQL)
└── fed/   # Frontend — Interface Web (React 19 + Vite + Tailwind CSS)
```

Cada app é independente: tem seu próprio `package.json`, `tsconfig.json` e `.env`.  
Eles se comunicam via HTTP: o FED chama a API do BFF em `VITE_API_URL`.

---

## Pré-requisitos

- [Node.js](https://nodejs.org/) >= 20
- [Docker Desktop](https://www.docker.com/get-started) (Windows/Mac) ou [Docker Engine](https://docs.docker.com/engine/install/) + Docker Compose plugin (Linux)
- npm >= 9 (já vem com o Node)

---

## Rodando com Docker (recomendado)

Sobe os três serviços de uma vez com hot-reload:

```bash
docker compose up
```

| Serviço   | URL                        | Descrição           |
|-----------|----------------------------|---------------------|
| Frontend  | http://localhost:5173       | Interface web       |
| API BFF   | http://localhost:3000       | API REST            |
| PostgreSQL| localhost:5433              | Para DBeaver/pgAdmin|

> **Primeira vez?** Na primeira execução o banco estará vazio. Rode o seed em outro terminal:
> ```bash
> docker compose exec bff npm run prisma:seed
> ```

Para parar: `Ctrl+C` ou `docker compose down`  
Para apagar os dados do banco também: `docker compose down -v`

---

## Rodando sem Docker (desenvolvimento local)

### 1. Banco de dados (PostgreSQL via Docker)

```bash
docker compose up postgres -d
```

### 2. BFF

```bash
cd apps/bff
npm install
cp .env.example .env        # copie e ajuste se necessário
npm run prisma:generate     # gera o Prisma Client
npm run prisma:migrate      # cria as tabelas no banco
npm run prisma:seed         # popula com dados iniciais
npm run dev                 # inicia em http://localhost:3000
```

### 3. FED (em outro terminal)

```bash
cd apps/fed
npm install
cp .env.example .env        # copie e ajuste se necessário
npm run dev                 # inicia em http://localhost:5173
```

---

## Credenciais de Teste

Após rodar o seed, use qualquer um dos logins abaixo. Senha: **`caps123456`**

| Email                      | Perfil       |
|----------------------------|--------------|
| `recepcao@caps.local`      | Recepção     |
| `psicologo@caps.local`     | Técnico      |
| `coordenacao@caps.local`   | Coordenação  |

---

## Variáveis de Ambiente

### BFF — `apps/bff/.env`

| Variável        | Descrição                              | Padrão (`.env.example`)                                        |
|-----------------|----------------------------------------|----------------------------------------------------------------|
| `DATABASE_URL`  | String de conexão PostgreSQL           | `postgresql://postgres:caps_quixada123@localhost:5433/caps_quixada` |
| `JWT_SECRET`    | Chave secreta para assinar tokens JWT  | `dev_secret_altere_em_producao`                                |
| `PORT`          | Porta do servidor                      | `3000`                                                         |
| `NODE_ENV`      | Ambiente de execução                   | `development`                                                  |
| `CORS_ORIGIN`   | Origem permitida pelo CORS             | `http://localhost:5173`                                        |

### FED — `apps/fed/.env`

| Variável        | Descrição                | Padrão (`.env.example`)      |
|-----------------|--------------------------|------------------------------|
| `VITE_API_URL`  | URL base da API do BFF   | `http://localhost:3000`      |

---

## Scripts disponíveis

### BFF (`cd apps/bff`)

| Script                   | Descrição                                   |
|--------------------------|---------------------------------------------|
| `npm run dev`            | Inicia com hot-reload (tsx watch)           |
| `npm run build`          | Compila TypeScript para `dist/`             |
| `npm start`              | Executa o build de produção                 |
| `npm run typecheck`      | Verifica tipos sem compilar                 |
| `npm run prisma:generate`| Gera o Prisma Client                        |
| `npm run prisma:migrate` | Aplica migrations (cria/atualiza tabelas)   |
| `npm run prisma:seed`    | Popula o banco com dados iniciais           |
| `npm run prisma:studio`  | Abre o Prisma Studio (UI visual do banco)   |

### FED (`cd apps/fed`)

| Script              | Descrição                             |
|---------------------|---------------------------------------|
| `npm run dev`       | Inicia Vite com HMR                   |
| `npm run build`     | Gera build de produção em `dist/`     |
| `npm run preview`   | Visualiza o build localmente          |
| `npm run typecheck` | Verifica tipos sem compilar           |

---

## Documentação de Arquitetura

Veja [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) para uma descrição completa da arquitetura, módulos do BFF e endpoints da API.
