# Arquitetura do Sistema — CAPS Quixadá

## Visão Geral

```
┌─────────────────────────────────────────────────┐
│                   Docker Network                 │
│                                                  │
│   ┌──────────┐  HTTP  ┌──────────┐             │
│   │   FED    │───────▶│   BFF    │             │
│   │  :5173   │        │  :3000   │             │
│   │          │        │          │  SQL         │
│   │React+Vite│        │Express + │─────────────▶│ PostgreSQL │
│   └──────────┘        │  Prisma  │             │   :5432    │
│                        └──────────┘             │            │
└─────────────────────────────────────────────────┘

Externamente:
  Navegador → http://localhost:5173 (FED)
  API calls → http://localhost:3000 (BFF)
  DB client → localhost:5433        (PostgreSQL, porta mapeada)
```

---

## BFF — Backend for Frontend (`apps/bff`)

### Responsabilidade
API REST que serve exclusivamente o frontend deste sistema. Não é uma API pública genérica — ela expõe exatamente o que o FED precisa, no formato que ele precisa.

### Tech Stack
- **Runtime**: Node.js 22 + TypeScript (CommonJS para compatibilidade com Prisma)
- **Framework**: Express 5
- **ORM**: Prisma 7 com adapter `@prisma/adapter-pg` (pool gerenciado pelo Prisma)
- **Banco**: PostgreSQL 14
- **Autenticação**: JWT (Bearer token, 8h de validade) + bcryptjs
- **Validação**: Zod 4

### Estrutura de Pastas

```
apps/bff/
├── prisma/
│   ├── schema.prisma          # Schema com 20+ modelos e 2 views
│   ├── seed.js                # Seed inicial (3 profissionais)
│   └── migrations/            # Histórico de migrations SQL
│
├── src/
│   ├── server.ts              # Entry point: Express + middlewares globais + shutdown gracioso
│   ├── client.ts              # Singleton do PrismaClient
│   │
│   ├── config/
│   │   └── env.ts             # Validação das variáveis de ambiente (DATABASE_URL, JWT_SECRET, PORT)
│   │
│   ├── middlewares/
│   │   ├── auth.ts            # autenticar() (Bearer JWT) + exigirPerfil(...perfis)
│   │   └── erro.ts            # Error handler centralizado (Zod→400, AppError, P2002→409, etc.)
│   │
│   ├── modules/               # Um diretório por domínio de negócio
│   │   ├── pacientes/
│   │   │   ├── routes.ts      # Express Router + handlers
│   │   │   ├── service.ts     # Regras de negócio + acesso Prisma
│   │   │   └── schema.ts      # Schemas Zod + tipos exportados
│   │   └── profissionais/
│   │       ├── routes.ts
│   │       ├── service.ts
│   │       └── schema.ts
│   │
│   ├── types/
│   │   └── express.d.ts       # Augmentation: Request.profissional { id, nome, perfil }
│   │
│   └── utils/
│       ├── async-handler.ts   # Wrapper Promise→next(err) para Express
│       ├── erros.ts           # Classe AppError(statusCode, message, detalhes?)
│       ├── ids.ts             # paraBigInt(valor, campo) — parseia params de URL
│       └── json.ts            # jsonSafe() — serializa BigInt como string
│
├── package.json
├── tsconfig.json
├── prisma7.config.ts
├── Dockerfile.dev
└── .env.example
```

### Endpoints da API

| Método | Rota                                   | Auth | Perfis                                |
|--------|----------------------------------------|------|---------------------------------------|
| `GET`  | `/health`                              | Não  | —                                     |
| `POST` | `/auth/login`                          | Não  | —                                     |
| `GET`  | `/auth/me`                             | Sim  | Qualquer                              |
| `GET`  | `/pacientes/origens-encaminhamento`    | Não  | — (necessário no form pré-login)      |
| `POST` | `/pacientes/acolhimento`               | Sim  | recepcao, tecnico, coordenacao, admin |
| `GET`  | `/pacientes?nome=&take=20&skip=0`      | Sim  | Qualquer                              |
| `GET`  | `/pacientes/resumo?situacao=`          | Sim  | Qualquer                              |
| `GET`  | `/pacientes/:id`                       | Sim  | Qualquer                              |

### Perfis de Acesso (enum `PerfilAcesso`)
- `recepcao` — recepcionista
- `tecnico` — psicólogo, assistente social, etc.
- `coordenacao` — coordenador do CAPS
- `admin` — administrador do sistema

### Padrão de módulos
Cada domínio segue o mesmo padrão de 3 arquivos:
1. **`routes.ts`** — registra as rotas no Express Router, aplica middlewares de auth, delega ao service
2. **`service.ts`** — contém as regras de negócio e acesso ao banco via Prisma
3. **`schema.ts`** — define os schemas Zod para validação de entrada e exporta os tipos inferidos

### Tratamento de erros
Cadeia centralizada em `src/middlewares/erro.ts`:
1. `ZodError` → 400 com campo `detalhes` estruturado
2. `AppError` → status code definido pela aplicação
3. Prisma `P2002` (unique violation) → 409
4. Prisma `P2025` (record not found) → 404
5. Prisma `P2003` (FK violation) → 400
6. Demais → 500

### Observações importantes
- **BigInt**: todos os IDs são `BigInt` (BIGSERIAL no Postgres). A função `jsonSafe()` serializa BigInt para string antes de enviar ao cliente. No FED, IDs chegam como `string`.
- **CORS**: a origem permitida é configurada via `CORS_ORIGIN` no `.env`. Em desenvolvimento, aponta para `http://localhost:5173`.

---

## FED — Frontend (`apps/fed`)

### Responsabilidade
Interface web Single Page Application (SPA) que consome a API do BFF.

### Tech Stack
- **Build tool**: Vite 6 com HMR (Hot Module Replacement)
- **Framework**: React 19 com TypeScript
- **Roteamento**: React Router DOM 7
- **Estilização**: Tailwind CSS 3 + fontes Google (Fraunces + Inter)
- **Comunicação com API**: `fetch` nativo em `src/lib/api.ts`

### Estrutura de Pastas

```
apps/fed/
├── index.html                 # Entry HTML do Vite
│
├── src/
│   ├── main.tsx               # createRoot → <StrictMode><App /></StrictMode>
│   ├── App.tsx                # BrowserRouter + Routes + Layout
│   ├── index.css              # Tailwind directives + estilos base
│   │
│   ├── lib/
│   │   └── api.ts             # Cliente HTTP: sessao (localStorage), funções de API
│   │
│   ├── pages/
│   │   ├── Login.tsx          # Formulário de login
│   │   ├── Pacientes.tsx      # Grid de pacientes com filtros de situação
│   │   ├── FichaAdmissao.tsx  # Formulário de acolhimento (multisseção)
│   │   └── Painel.tsx         # Dashboard com KPIs (em desenvolvimento)
│   │
│   └── components/
│       └── Layout.tsx         # Sidebar vertical com navegação
│
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── package.json
├── tsconfig.json
├── Dockerfile.dev
└── .env.example
```

### Roteamento

| Path        | Componente        | Auth necessária |
|-------------|-------------------|-----------------|
| `/login`    | `Login`           | Não             |
| `/`         | `Inicio` (inline) | Sim             |
| `/pacientes`| `Pacientes`       | Sim             |
| `/cadastro` | `FichaAdmissao`   | Sim             |

### Autenticação no FED
- Token JWT salvo em `localStorage` com chave `caps_token`
- Dados do profissional salvos em `localStorage` com chave `caps_profissional`
- Funções `sessao.token()`, `sessao.salvar()`, `sessao.limpar()` em `src/lib/api.ts`
- 401 recebido da API limpa a sessão automaticamente

---

## Banco de Dados (PostgreSQL)

### Modelos principais
| Modelo | Descrição |
|--------|-----------|
| `Profissional` | Usuário do sistema (login, perfil) |
| `Paciente` | Dados cadastrais completos |
| `Admissao` | Entrada no CAPS por encaminhamento |
| `PacienteSituacao` | Estado clínico atual |
| `Agendamento` | Consultas agendadas |
| `Atendimento` | Atendimentos realizados com evolução |
| `Pts` | Projeto Terapêutico Singular |
| `PacienteMedicamento` | Prescrições ativas |
| `LogAcessoProntuario` | Auditoria LGPD |

### Views
- `v_resumo_paciente` — situação atual, último atendimento, total de crises
- `v_faltas_sem_remarcacao` — agendamentos com falta sem remarcação

---

## Próximos módulos planejados (nextgen)

Conforme o schema do banco já antecipa:

| Módulo | Tabelas principais |
|--------|-------------------|
| Agenda | `Agendamento`, `DisponibilidadeProfissional` |
| Atendimento | `Atendimento` com evolução e mudança de situação |
| PTS | `Pts`, `PtsEquipe`, `PtsAtualizacao` |
| Medicamentos/CAF | `Medicamento`, `PacienteMedicamento`, `RetiradaMedicamento` |
| Integrações | `LogIntegracao` (PREFEITURA, CAF, ESUS) |
