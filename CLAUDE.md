# Regras para IAs neste projeto — CAPS Quixadá

Este arquivo é lido automaticamente por qualquer IA que trabalhe neste repositório.
**Leia com atenção antes de qualquer ação.**

---

## 1. Separation of Concerns (SoC) é inegociável

Todo código novo **deve** respeitar a separação de responsabilidades já estabelecida.

### Regra por camada — BFF (`apps/bff`)

| Arquivo | O que pertence aqui | O que NÃO pertence aqui |
|---------|---------------------|--------------------------|
| `schema.ts` | Schemas Zod, tipos exportados com `z.infer<>` | Lógica de negócio, acesso ao banco |
| `service.ts` | Regras de negócio, todo acesso ao Prisma/banco | Lógica HTTP, validação de entrada raw |
| `routes.ts` | Receber request, chamar schema para validar, chamar service, devolver response | Schema Zod inline, `prisma.*` direto, lógica de negócio |

### Regra por camada — FED (`apps/fed`)

| Arquivo/pasta | O que pertence aqui |
|---------------|---------------------|
| `src/lib/api.ts` | Toda comunicação HTTP com o BFF |
| `src/pages/` | Orquestração de estado e layout da página |
| `src/components/` | Componentes visuais reutilizáveis, sem lógica de negócio |

### Checklist antes de criar qualquer código novo

- [ ] O acesso ao banco está em `service.ts`, não em `routes.ts`?
- [ ] A validação de entrada está em `schema.ts`, não inline na rota?
- [ ] A rota não importa `prisma` nem constrói schemas Zod diretamente?
- [ ] No FED, as chamadas HTTP passam por `src/lib/api.ts`?

---

## 2. Antes de alterar código existente — explique primeiro

Se você identificar que precisa modificar um arquivo que **já existe**, você deve:

1. **Dizer o que vai alterar** — qual arquivo, qual função, qual linha
2. **Dizer por que vai alterar** — qual problema resolve, qual regra está sendo aplicada
3. **Aguardar confirmação** antes de executar a mudança

Exemplo do formato esperado:

> Vou alterar `src/modules/pacientes/routes.ts`, linha 23, removendo o acesso direto ao `prisma`.
> **Motivo:** a rota está fazendo o papel do service, violando o SoC.
> Posso prosseguir?

Nunca modifique código existente silenciosamente.

---

## 3. Decisões de tecnologia — pergunte antes

Qualquer escolha de tecnologia nova (biblioteca, framework, banco de dados, ferramenta de build) deve ser apresentada ao usuário antes de ser implementada. Não assuma padrões. Pergunte.

---

## 4. Contexto do projeto

- **Projeto**: Sistema de gestão do CAPS Quixadá (Centro de Atenção Psicossocial)
- **Disciplina**: Web 2 — projeto em grupo
- **Ambiente**: Linux e Windows — padronização via Docker é obrigatória
- **Arquitetura**: microserviços com pastas simples
  - `apps/bff` — API REST (Node.js + Express + Prisma + PostgreSQL)
  - `apps/fed` — SPA (React 19 + Vite + Tailwind CSS)
- **Documentação**: leia `docs/ARCHITECTURE.md` e `docs/MODIFICACOES_BACKEND.md` para entender o histórico e a arquitetura completa

---

## 5. Para rodar o projeto

```bash
# Tudo via Docker (recomendado)
docker compose up

# Seed do banco (primeira vez)
docker compose exec bff npm run prisma:seed
```

Veja o `README.md` na raiz para instruções completas.
