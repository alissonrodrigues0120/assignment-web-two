# Modificações realizadas — back-end do CAPS (1º corte)

Data: 23/11/2026
Escopo: autenticação/perfis + acolhimento transacional + leitura de prontuário com auditoria.

---

## 1. Visão geral

Antes: projeto com schema Prisma 7.10.1 + PostgreSQL, migration inicial, seed e `src/test-db.ts`, sem camada de API.

Depois: API HTTP em Express + TypeScript com:

- login JWT e controle por perfil (`PerfilAcesso`);
- acolhimento completo gravado em uma única transação;
- listagem, resumo (views do banco) e leitura de prontuário;
- auditoria de acesso ao prontuário (LGPD);
- validação com Zod, tratamento padronizado de erros e serialização de `BigInt`.

---

## 2. Arquivos criados

| Arquivo | Finalidade |
| --- | --- |
| `tsconfig.json` | Configuração TypeScript (CommonJS, `rootDir: src`, `outDir: dist`, strict). |
| `src/server.ts` | App Express: `/health`, routers, error handler, shutdown graceful com `$disconnect()`. |
| `src/config/env.ts` | Validação obrigatória de `DATABASE_URL` e `JWT_SECRET`; porta via `PORT`. |
| `src/utils/erros.ts` | Classe `AppError(statusCode, message, detalhes)`. |
| `src/utils/json.ts` | `jsonSafe()`: converte `BigInt` em string antes do `res.json()`. |
| `src/utils/ids.ts` | `paraBigInt()` para parâmetros de URL. |
| `src/utils/async-handler.ts` | Wrapper que encaminha promessas rejeitadas ao middleware de erro. |
| `src/types/express.d.ts` | Augmentation de `Request` com `profissional` autenticado. |
| `src/middlewares/auth.ts` | `autenticar` (Bearer JWT) e `exigirPerfil(...)`. |
| `src/middlewares/erro.ts` | Zod → 400; P2002 → 409; P2025 → 404; P2003 → 400; demais → 500. |
| `src/modules/profissionais/schema.ts` | Schema Zod do login. |
| `src/modules/profissionais/service.ts` | `login()` (bcrypt + JWT + `ultimoAcessoEm`) e `buscarPerfil()`. |
| `src/modules/profissionais/routes.ts` | `POST /auth/login`, `GET /auth/me`. |
| `src/modules/pacientes/schema.ts` | Zod do acolhimento (dados cadastrais, admissão, crises, família, medicamentos, situação, PTS) e da listagem. |
| `src/modules/pacientes/service.ts` | Regras de negócio + `$transaction` do acolhimento; listar, buscar (com auditoria) e resumo via view. |
| `src/modules/pacientes/routes.ts` | Rotas de pacientes (todas autenticadas). |
| `docs/MODIFICACOES_BACKEND.md` | Este arquivo. |

## 3. Arquivos modificados

| Arquivo | Alteração |
| --- | --- |
| `prisma/schema.prisma` | Em `Profissional`: `senhaHash String? @map("senha_hash") @db.VarChar(255)` e `ultimoAcessoEm DateTime? @map("ultimo_acesso_em") @db.Timestamptz()`. |
| `prisma/migrations/20261123035121_add_auth_profissional/migration.sql` | Nova migration (ver SQL abaixo). |
| `prisma/seed.js` | `require('bcryptjs')` + 3 profissionais de exemplo com senha hasheada. |
| `src/client.ts` | Substituído `new Pool()` por `new PrismaPg({ connectionString: env.databaseUrl })` (padrão Prisma 7) e log condicional. |
| `package.json` | Dependências `express`, `zod`, `jsonwebtoken`, `bcryptjs`; dev `@types/express`, `@types/jsonwebtoken`; scripts `dev`, `build`, `start`, `typecheck`, `prisma:*`. |
| `.env` | Adicionadas as chaves `JWT_SECRET` (valor gerado aleatório, não documentado aqui) e `PORT=3000`. `DATABASE_URL` já existia. |
| `.gitignore` | Adicionado `/dist`. |

### SQL da nova migration

```sql
-- AlterTable
ALTER TABLE "profissional" ADD COLUMN     "senha_hash" VARCHAR(255),
ADD COLUMN     "ultimo_acesso_em" TIMESTAMPTZ;

-- Sequência usada pelo back-end para gerar numero_prontuario sem conflito
CREATE SEQUENCE IF NOT EXISTS seq_numero_prontuario START WITH 1 INCREMENT BY 1;
```

---

## 4. Endpoints

Todos os endpoints de pacientes exigem `Authorization: Bearer <token>`.

| Método | Rota | Perfis | Descrição |
| --- | --- | --- | --- |
| POST | `/auth/login` | público | Login por e-mail/senha; retorna `{ token, profissional }`. |
| GET | `/auth/me` | autenticado | Dados do profissional logado. |
| GET | `/health` | público | Health check. |
| GET | `/pacientes/origins-encaminhamento` | autenticado | Tabela auxiliar de origens (seed). |
| POST | `/pacientes/acolhimento` | recepcao, tecnico, coordenacao, admin | Cadastro + acolhimento transacional. |
| GET | `/pacientes?nome=&take=20&skip=0` | autenticado | Lista resumida. |
| GET | `/pacientes/resumo?situacao=crise` | autenticado | Dados da view `v_resumo_paciente`. |
| GET | `/pacientes/:id` | autenticado | Prontuário completo + grava log `visualizou`. |

### Exemplo de payload do acolhimento

```json
{
  "nome": "Maria da Silva",
  "cpf": "12345678909",
  "cns": "123456789012345",
  "dataNascimento": "1985-04-12",
  "identidadeGenero": "mulher_cis",
  "etniaCor": "parda",
  "responsaveis": [{ "nome": "Joao da Silva", "parentesco": "irmao", "principal": true }],
  "origemId": 1,
  "encaminhamentoDoc": "enc-001.pdf",
  "queixaPrincipal": "Crise recorrente",
  "elegivel": true,
  "crises": [{ "descricao": "Crise em 2025", "houveInternacao": false }],
  "familia": [{ "parentesco": "mae", "descricao": "Historico de depressao" }],
  "medicamentos": [{ "nome": "Sertralina", "concentracao": "50mg", "posologia": "1 comp manha" }],
  "estado": "atencao",
  "justificativa": "Avaliacao inicial",
  "retornoSugeridoEm": "2026-12-10",
  "objetivos": "Estabilizacao e adesao ao tratamento"
}
```

Regras aplicadas no acolhimento:

- `numeroProntuario` omitido → gerado pela sequence (`P000001`, `P000002`, ...).
- Origem com `exigeDocumento = true` sem `encaminhamentoDoc` → 400.
- `elegivel: false` → status de tratamento `transferido` e `motivoInelegivel` preenchido.
- `elegivel: true`/omitido → status `em_acompanhamento`.
- Profissional logado entra automaticamente na equipe do PTS.
- Qualquer falha na transação desfaz todas as gravações (inclusive o `nextval` da sequence).

---

## 5. Scripts disponíveis

```bash
npm run dev            # tsx watch src/server.ts
npm run typecheck      # tsc --noEmit
npm run build          # tsc -p tsconfig.json → dist/
npm start              # node dist/server.js
npm run prisma:generate
npm run prisma:migrate
npm run prisma:deploy
npm run prisma:seed
npm run prisma:studio
```

---

## 6. Verificação executada

- `npm run typecheck` ✅
- `npm run build` ✅
- Login, `/me`, acolhimento, resumo, listagem e prontuário por ID via HTTP ✅
- 401 sem token e com token inválido ✅
- 400 por documento obrigatório ausente ✅
- 409 por CPF duplicado ✅
- 400 por profissional inválido na equipe, com rollback confirmado (contagem de pacientes inalterada) ✅
- Auditoria no banco: registros `criou` e `visualizou` em `log_acesso_prontuario` ✅

---

## 7. Credenciais de teste (desenvolvimento)

Senha para todos: `caps123456`

- `recepcao@caps.local`
- `psicologo@caps.local`
- `coordenacao@caps.local`

---

## 8. Observações de ambiente

- Container Docker `caps_postgres` foi iniciado; migration inicial e nova migration aplicadas; seed executado.
- Os symlinks de `.bin` (`prisma`, `tsc`, `tsx`) estavam quebrados nesta instalação e foram recriados dentro de `node_modules` (não são arquivos versionados).
- `npm audit` reportou 3 vulnerabilidades altas em dependências do projeto — revisar separadamente.
- Em produção: trocar `JWT_SECRET`, trocar as senhas do seed, usar `prisma migrate deploy` e não expor o seed de desenvolvimento.

## 9. Correções de SoC aplicadas (28/11/2026)

Dois pontos de violação de Separation of Concerns foram identificados e corrigidos no módulo `pacientes`:

### 9.1 `GET /origens-encaminhamento` — acesso ao banco movido para o service

**Antes:** `routes.ts` chamava `prisma.origemEncaminhamento.findMany()` diretamente, misturando responsabilidade de rota com acesso a dados.

**Depois:** função `listarOrigens()` criada em `service.ts`. A rota apenas chama o service.

```ts
// service.ts — adicionado
export async function listarOrigens() {
  return prisma.origemEncaminhamento.findMany({ orderBy: { nome: 'asc' } });
}

// routes.ts — antes
const origens = await prisma.origemEncaminhamento.findMany({ orderBy: { nome: 'asc' } });
res.json(jsonSafe(origens));

// routes.ts — depois
res.json(jsonSafe(await listarOrigens()));
```

### 9.2 Validação inline de `situacao` — movida para `schema.ts`

**Antes:** `routes.ts` construía um schema Zod inline (`z.enum([...]).optional().parse(...)`), espalhando lógica de validação fora do `schema.ts`.

**Depois:** `resumoPacientesSchema` e o tipo `ResumoFiltros` exportados em `schema.ts`. A rota usa o schema pelo nome.

```ts
// schema.ts — adicionado
export const resumoPacientesSchema = z.object({
  situacao: z.enum(['estavel', 'atencao', 'crise']).optional(),
});
export type ResumoFiltros = z.infer<typeof resumoPacientesSchema>;

// routes.ts — antes
const situacao = z.enum(['estavel', 'atencao', 'crise']).optional().parse(req.query.situacao);

// routes.ts — depois
const { situacao } = resumoPacientesSchema.parse(req.query);
```

### Resultado: régua clara por camada

| Arquivo | Responsabilidade única |
|---------|------------------------|
| `schema.ts` | Toda validação de entrada e tipos exportados |
| `service.ts` | Toda lógica de negócio e acesso ao banco |
| `routes.ts` | Receber HTTP → validar via schema → delegar ao service → responder |

---

## 9.1. Ficha de admissão: gênero "outro" e "não estudou" (06/12/2026)

A ficha coletava esses dados, mas o banco não tinha onde guardá-los, e eles se perdiam.

| Mudança | Onde |
|---------|------|
| Novo valor `NE` (não estudou) no enum `EscolaridadeNivel`; `null` continua sendo "não informado" | `schema.prisma`, `schema.ts` (criação e PATCH) |
| Nova coluna `paciente.identidade_genero_descricao` (`VARCHAR(80)`), texto livre quando `identidade_genero = 'outro'` | `schema.prisma`, `schema.ts`, `service.ts` (criação e atualização) |
| Migration `20261206150000_genero_descricao_escolaridade_ne` | `prisma/migrations/` |

Como o Prisma Client é gerado na imagem, é preciso reconstruir o BFF: `docker compose up --build`.

Também mudou: o FED passou a enviar `telefone` e o telefone do responsável só com dígitos, como já fazia com CPF e CNS. Registros antigos com máscara continuam sendo exibidos corretamente.

---

## 9.2. Agenda: profissionais, escala e horários disponíveis (06/12/2026)

Cada horário da agenda passa a oferecer só profissionais que:
1. estão na **escala** (`disponibilidade_profissional`) e cujo turno comporta o atendimento inteiro;
2. têm a **função** que o tipo exige (`tipo_atendimento.funcao_id`; `null` = qualquer função que atende);
3. estão **livres** pela duração do tipo (`tipo_atendimento.duracao_min`).

### Banco (migration `20261206160000_agenda_profissionais`)

| Mudança | Detalhe |
|---------|---------|
| `tipo_atendimento.funcao_id` | FK opcional para `funcao_profissional` |
| `agendamento.sala` / `agendamento.observacao` | Texto opcional (`VARCHAR(30)` / `TEXT`) |
| Índice `idx_disponibilidade_profissional_dia` | `(profissional_id, dia_semana)` |

### Novos endpoints

| Método | Rota | Perfil | Descrição |
|--------|------|--------|-----------|
| `GET` | `/profissionais?atende=true&inativos=true` | logado | Lista com função e escala (`turnos: [{ diaSemana, inicio, fim }]`) |
| `GET` | `/profissionais/funcoes` | logado | Funções para o formulário de cadastro |
| `PATCH` | `/profissionais/:id` | admin | Edita dados, senha, perfil e ativo; o admin não pode se desativar nem trocar o próprio perfil |
| `PUT` | `/profissionais/:id/disponibilidades` | admin | Substitui a escala semanal; valida `HH:MM`, início < fim e turnos sem sobreposição |
| `GET` | `/agendamentos/tipos` | logado | Tipos com duração e função |
| `GET` | `/agendamentos/horarios?data=AAAA-MM-DD&tipoId=&profissionalId=` | logado | Grade do dia em blocos de 30 min, com os profissionais de cada horário e o campo `disponivel` |

### `POST /agendamentos` passou a validar

- data/hora no futuro;
- função do profissional compatível com o tipo;
- atendimento inteiro dentro de um turno da escala;
- conflito com o profissional **e** com o paciente, considerando a duração de cada atendimento. Usa `pg_advisory_xact_lock` por profissional, para dois pedidos simultâneos não passarem juntos;
- aceita `sala` e `observacao`. `dataHora` deve ser enviado **com fuso** (ex.: `toISOString()`).

`GET /agendamentos` passou a aceitar `take` até 500, para buscar um período inteiro.

### Fuso horário

A escala guarda horas locais (colunas `TIME`). `src/utils/horario.ts` converte usando UTC−3 fixo (America/Fortaleza não tem horário de verão), então o resultado não depende do fuso do servidor.

### Seed

Cria o usuário **admin** (`admin@caps.local`) e os profissionais que atendem, com escala:

| Profissional | E-mail | Escala |
|--------------|--------|--------|
| João Psicólogo | `psicologo@caps.local` | seg–sex 13:00–17:00 |
| Paula Psicóloga | `psicologa@caps.local` | seg–sex 08:00–12:00 |
| Dra. Helena Costa (Psiquiatra) | `psiquiatra@caps.local` | seg/qua/sex 08:00–12:00, ter 13:00–17:00 |

A escala só é criada para quem ainda não tem nenhuma, então rodar o seed de novo não apaga ajustes feitos pela tela de administração.

---

## 9.3. Folha de evolução: regras do registro (07/12/2026)

`registrarEvolucaoClinica` (`src/modules/pacientes/service.ts`) — `POST /pacientes/:id/evolucoes`:

- Tudo roda numa **transação**: a evolução (`atendimento`), o agendamento marcado como `realizado` e o log de acesso são gravados juntos ou nenhum.
- Vincular a um agendamento (`agendamentoId`) agora exige:
  - que ele seja do mesmo paciente (400);
  - que seja **do profissional logado** (403);
  - status `agendado` ou `confirmado` (400 para `realizado`, `faltou`, `cancelado`, `remarcado`).
- A troca para `realizado` é condicional ao status; se outra requisição já o alterou, responde 409.
- Continua sem rota de edição/exclusão: evolução salva é permanente (prontuário).

No FED, a folha virou um componente único (`compartilhado/components/FolhaEvolucao.tsx`) que registra pela API e mostra o histórico.

---

## 10. Próximos passos sugeridos (funcionalidades)

1. Módulo de agenda (`Agendamento` + `DisponibilidadeProfissional`) com checagem de sobreposição usando `tipoAtendimento.duracaoMin`.
2. Registro de atendimento com evolução, mudança de `pacienteSituacao`, retorno sugerido e atualização do status do agendamento.
3. Módulo de PTS com atualizações por área (`PtsAtualizacao`) e controle de PTS ativo.
4. Medicamentos/CAF, integrações (`LogIntegracao`) e relatórios com as views.

---

## 10. Como rodar o projeto pela primeira vez (BFF e FED)

> O projeto foi reorganizado em arquitetura microserviços. BFF e FED são apps independentes dentro de `apps/`.
> Leia também o `README.md` na raiz e o `docs/ARCHITECTURE.md` para entender a estrutura completa.

### Pré-requisitos

- [Node.js](https://nodejs.org/) >= 20
- [Docker Desktop](https://www.docker.com/get-started) (Windows/Mac) ou Docker Engine + Docker Compose (Linux)

---

### Opção A — Docker (recomendado, funciona igual no Windows e Linux)

```bash
# Na raiz do projeto, sobe tudo: PostgreSQL + BFF + FED
docker compose up

# Em outro terminal, rode o seed para popular o banco (só na primeira vez)
docker compose exec bff npm run prisma:seed
```

| Serviço    | URL                   |
|------------|-----------------------|
| Frontend   | http://localhost:5173 |
| API BFF    | http://localhost:3000 |
| PostgreSQL | localhost:5433        |

Para parar: `Ctrl+C` → `docker compose down`

---

### Opção B — Sem Docker (desenvolvimento local)

#### 1. Banco de dados (PostgreSQL via Docker)
```bash
docker compose up postgres -d
```

#### 2. BFF
```bash
cd apps/bff
npm install
cp .env.example .env        # copie; ajuste se necessário
npm run prisma:generate     # gera o Prisma Client
npm run prisma:migrate      # cria as tabelas no banco
npm run prisma:seed         # popula com dados iniciais
npm run dev                 # inicia em http://localhost:3000
```

#### 3. FED (em outro terminal)
```bash
cd apps/fed
npm install
cp .env.example .env        # copie; ajuste se necessário
npm run dev                 # inicia em http://localhost:5173
```

---

### Credenciais de teste (após o seed)

Senha para todos: **`caps123456`**

| Email                    | Perfil      |
|--------------------------|-------------|
| `recepcao@caps.local`    | Recepção    |
| `psicologo@caps.local`   | Técnico     |
| `coordenacao@caps.local` | Coordenação |
| `admin@caps.local`       | Admin       |
| `psicologa@caps.local`   | Técnico     |
| `psiquiatra@caps.local`  | Técnico     |
