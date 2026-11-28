-- CreateEnum
CREATE TYPE "PerfilAcesso" AS ENUM ('recepcao', 'tecnico', 'coordenacao', 'admin');

-- CreateEnum
CREATE TYPE "IdentidadeGenero" AS ENUM ('mulher_cis', 'mulher_trans', 'homem_cis', 'homem_trans', 'outro');

-- CreateEnum
CREATE TYPE "EtniaCor" AS ENUM ('branca', 'preta', 'parda', 'amarela', 'indigena', 'nao_informada');

-- CreateEnum
CREATE TYPE "EscolaridadeNivel" AS ENUM ('IEF1', 'IEF2', 'IEM', 'IES');

-- CreateEnum
CREATE TYPE "EscolaridadeSituacao" AS ENUM ('completo', 'incompleto', 'cursando');

-- CreateEnum
CREATE TYPE "EstadoCivil" AS ENUM ('casado', 'solteiro', 'uniao_consensual', 'viuvo', 'separado_divorciado');

-- CreateEnum
CREATE TYPE "TipoOutraRenda" AS ENUM ('LOAS', 'BOLSA_FAMILIA', 'PENSAO', 'OUTROS');

-- CreateEnum
CREATE TYPE "EstadoPaciente" AS ENUM ('estavel', 'atencao', 'crise');

-- CreateEnum
CREATE TYPE "StatusTratamento" AS ENUM ('em_acompanhamento', 'alta', 'abandono', 'transferido');

-- CreateEnum
CREATE TYPE "StatusAgendamento" AS ENUM ('agendado', 'confirmado', 'realizado', 'faltou', 'remarcado', 'cancelado');

-- CreateEnum
CREATE TYPE "CanalContato" AS ENUM ('ligacao', 'whatsapp', 'agente_saude', 'presencial');

-- CreateEnum
CREATE TYPE "OrigemRetirada" AS ENUM ('CAF', 'MANUAL');

-- CreateEnum
CREATE TYPE "SistemaIntegracao" AS ENUM ('PREFEITURA', 'CAF', 'ESUS', 'OUTRO');

-- CreateEnum
CREATE TYPE "DirecaoIntegracao" AS ENUM ('envio', 'recebe');

-- CreateEnum
CREATE TYPE "AcaoProntuario" AS ENUM ('visualizou', 'criou', 'editou', 'exportou');

-- CreateTable
CREATE TABLE "funcao_profissional" (
    "id" SMALLSERIAL NOT NULL,
    "nome" VARCHAR(60) NOT NULL,
    "atende" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "funcao_profissional_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profissional" (
    "id" BIGSERIAL NOT NULL,
    "funcao_id" SMALLINT NOT NULL,
    "nome" VARCHAR(150) NOT NULL,
    "registro_conselho" VARCHAR(30),
    "cns" CHAR(15),
    "email" VARCHAR(150),
    "perfil_acesso" "PerfilAcesso" NOT NULL DEFAULT 'tecnico',
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profissional_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "paciente" (
    "id" BIGSERIAL NOT NULL,
    "numero_prontuario" VARCHAR(20) NOT NULL,
    "cns" CHAR(15),
    "cpf" CHAR(11),
    "nome" VARCHAR(150) NOT NULL,
    "nome_social" VARCHAR(150),
    "data_nascimento" DATE,
    "filiacao" VARCHAR(300),
    "identidade_genero" "IdentidadeGenero",
    "etnia_cor" "EtniaCor",
    "endereco" VARCHAR(200),
    "bairro" VARCHAR(80),
    "cidade" VARCHAR(80) DEFAULT 'Quixadá',
    "uf" CHAR(2) DEFAULT 'CE',
    "telefone" VARCHAR(20),
    "escolaridade_nivel" "EscolaridadeNivel",
    "escolaridade_situacao" "EscolaridadeSituacao",
    "estado_civil" "EstadoCivil",
    "conjuge" VARCHAR(150),
    "tem_filhos" BOOLEAN,
    "qtd_filhos" SMALLINT,
    "gestacoes" SMALLINT,
    "partos" SMALLINT,
    "abortos" SMALLINT,
    "profissao" VARCHAR(100),
    "situacao_ocupacional" VARCHAR(100),
    "renda_familiar" DECIMAL(10,2),
    "reside_com" VARCHAR(200),
    "id_externo_prefeitura" VARCHAR(50),
    "criado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "paciente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "paciente_responsavel" (
    "id" BIGSERIAL NOT NULL,
    "paciente_id" BIGINT NOT NULL,
    "nome" VARCHAR(150) NOT NULL,
    "parentesco" VARCHAR(50),
    "telefone" VARCHAR(20),
    "principal" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "paciente_responsavel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "paciente_outra_renda" (
    "id" BIGSERIAL NOT NULL,
    "paciente_id" BIGINT NOT NULL,
    "tipo" "TipoOutraRenda" NOT NULL,
    "descricao" VARCHAR(100),

    CONSTRAINT "paciente_outra_renda_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "origem_encaminhamento" (
    "id" SMALLSERIAL NOT NULL,
    "nome" VARCHAR(60) NOT NULL,
    "exige_documento" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "origem_encaminhamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admissao" (
    "id" BIGSERIAL NOT NULL,
    "paciente_id" BIGINT NOT NULL,
    "data_admissao" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "origem_id" SMALLINT NOT NULL,
    "encaminhamento_doc" VARCHAR(255),
    "queixa_principal" TEXT,
    "diagnostico" TEXT,
    "comorbidades" TEXT,
    "observacoes" TEXT,
    "profissional_id" BIGINT,
    "elegivel" BOOLEAN,
    "motivo_inelegivel" TEXT,
    "criado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admissao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "historico_crise" (
    "id" BIGSERIAL NOT NULL,
    "paciente_id" BIGINT NOT NULL,
    "data_crise" DATE,
    "descricao" TEXT NOT NULL,
    "houve_internacao" BOOLEAN,
    "registrado_por" BIGINT,
    "criado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "historico_crise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "historico_familiar" (
    "id" BIGSERIAL NOT NULL,
    "paciente_id" BIGINT NOT NULL,
    "parentesco" VARCHAR(50),
    "descricao" TEXT NOT NULL,
    "registrado_por" BIGINT,
    "criado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "historico_familiar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "paciente_situacao" (
    "id" BIGSERIAL NOT NULL,
    "paciente_id" BIGINT NOT NULL,
    "estado" "EstadoPaciente" NOT NULL,
    "data_avaliacao" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "profissional_id" BIGINT NOT NULL,
    "justificativa" TEXT,
    "retorno_sugerido_em" DATE,

    CONSTRAINT "paciente_situacao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "paciente_status_tratamento" (
    "id" BIGSERIAL NOT NULL,
    "paciente_id" BIGINT NOT NULL,
    "status" "StatusTratamento" NOT NULL,
    "data_inicio" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "observacao" TEXT,
    "profissional_id" BIGINT,

    CONSTRAINT "paciente_status_tratamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pts" (
    "id" BIGSERIAL NOT NULL,
    "paciente_id" BIGINT NOT NULL,
    "data_inicio" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "objetivos" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pts_equipe" (
    "pts_id" BIGINT NOT NULL,
    "profissional_id" BIGINT NOT NULL,

    CONSTRAINT "pts_equipe_pkey" PRIMARY KEY ("pts_id","profissional_id")
);

-- CreateTable
CREATE TABLE "pts_atualizacao" (
    "id" BIGSERIAL NOT NULL,
    "pts_id" BIGINT NOT NULL,
    "profissional_id" BIGINT NOT NULL,
    "data_registro" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "descricao" TEXT NOT NULL,

    CONSTRAINT "pts_atualizacao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tipo_atendimento" (
    "id" SMALLSERIAL NOT NULL,
    "nome" VARCHAR(60) NOT NULL,
    "duracao_min" SMALLINT NOT NULL DEFAULT 30,

    CONSTRAINT "tipo_atendimento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "disponibilidade_profissional" (
    "id" BIGSERIAL NOT NULL,
    "profissional_id" BIGINT NOT NULL,
    "dia_semana" SMALLINT NOT NULL,
    "hora_inicio" TIME NOT NULL,
    "hora_fim" TIME NOT NULL,

    CONSTRAINT "disponibilidade_profissional_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agendamento" (
    "id" BIGSERIAL NOT NULL,
    "paciente_id" BIGINT NOT NULL,
    "profissional_id" BIGINT NOT NULL,
    "tipo_id" SMALLINT NOT NULL,
    "data_hora" TIMESTAMPTZ NOT NULL,
    "status" "StatusAgendamento" NOT NULL DEFAULT 'agendado',
    "remarcado_de_id" BIGINT,
    "motivo_falta" TEXT,
    "contatado_em" TIMESTAMPTZ,
    "canal_contato" "CanalContato",
    "criado_por" BIGINT,
    "criado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "agendamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "atendimento" (
    "id" BIGSERIAL NOT NULL,
    "agendamento_id" BIGINT,
    "paciente_id" BIGINT NOT NULL,
    "profissional_id" BIGINT NOT NULL,
    "tipo_id" SMALLINT NOT NULL,
    "data_hora" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "evolucao" TEXT NOT NULL,
    "criado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "atendimento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "medicamento" (
    "id" BIGSERIAL NOT NULL,
    "nome" VARCHAR(150) NOT NULL,
    "concentracao" VARCHAR(50),
    "forma" VARCHAR(50),
    "codigo_caf" VARCHAR(50),

    CONSTRAINT "medicamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "paciente_medicamento" (
    "id" BIGSERIAL NOT NULL,
    "paciente_id" BIGINT NOT NULL,
    "medicamento_id" BIGINT NOT NULL,
    "posologia" VARCHAR(200),
    "prescritor_id" BIGINT,
    "data_inicio" DATE,
    "data_fim" DATE,
    "ativo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "paciente_medicamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "retirada_medicamento" (
    "id" BIGSERIAL NOT NULL,
    "paciente_medicamento_id" BIGINT NOT NULL,
    "data_retirada" DATE NOT NULL,
    "quantidade" DECIMAL(10,2),
    "origem" "OrigemRetirada" NOT NULL DEFAULT 'CAF',
    "sincronizado_em" TIMESTAMPTZ,

    CONSTRAINT "retirada_medicamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "log_integracao" (
    "id" BIGSERIAL NOT NULL,
    "sistema" "SistemaIntegracao" NOT NULL,
    "direcao" "DirecaoIntegracao" NOT NULL,
    "entidade" VARCHAR(50),
    "entidade_id" BIGINT,
    "sucesso" BOOLEAN NOT NULL,
    "mensagem" TEXT,
    "criado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "log_integracao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "log_acesso_prontuario" (
    "id" BIGSERIAL NOT NULL,
    "profissional_id" BIGINT NOT NULL,
    "paciente_id" BIGINT NOT NULL,
    "acao" "AcaoProntuario" NOT NULL,
    "criado_em" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "log_acesso_prontuario_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "funcao_profissional_nome_key" ON "funcao_profissional"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "profissional_email_key" ON "profissional"("email");

-- CreateIndex
CREATE UNIQUE INDEX "paciente_numero_prontuario_key" ON "paciente"("numero_prontuario");

-- CreateIndex
CREATE UNIQUE INDEX "paciente_cns_key" ON "paciente"("cns");

-- CreateIndex
CREATE UNIQUE INDEX "paciente_cpf_key" ON "paciente"("cpf");

-- CreateIndex
CREATE UNIQUE INDEX "origem_encaminhamento_nome_key" ON "origem_encaminhamento"("nome");

-- CreateIndex
CREATE INDEX "idx_admissao_paciente" ON "admissao"("paciente_id");

-- CreateIndex
CREATE INDEX "idx_situacao_paciente" ON "paciente_situacao"("paciente_id", "data_avaliacao" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "tipo_atendimento_nome_key" ON "tipo_atendimento"("nome");

-- CreateIndex
CREATE INDEX "idx_agendamento_paciente" ON "agendamento"("paciente_id", "data_hora" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "atendimento_agendamento_id_key" ON "atendimento"("agendamento_id");

-- CreateIndex
CREATE INDEX "idx_atendimento_paciente" ON "atendimento"("paciente_id", "data_hora" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "medicamento_codigo_caf_key" ON "medicamento"("codigo_caf");

-- CreateIndex
CREATE UNIQUE INDEX "medicamento_nome_concentracao_forma_key" ON "medicamento"("nome", "concentracao", "forma");

-- AddForeignKey
ALTER TABLE "profissional" ADD CONSTRAINT "profissional_funcao_id_fkey" FOREIGN KEY ("funcao_id") REFERENCES "funcao_profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paciente_responsavel" ADD CONSTRAINT "paciente_responsavel_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "paciente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paciente_outra_renda" ADD CONSTRAINT "paciente_outra_renda_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "paciente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admissao" ADD CONSTRAINT "admissao_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admissao" ADD CONSTRAINT "admissao_origem_id_fkey" FOREIGN KEY ("origem_id") REFERENCES "origem_encaminhamento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admissao" ADD CONSTRAINT "admissao_profissional_id_fkey" FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historico_crise" ADD CONSTRAINT "historico_crise_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "paciente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historico_crise" ADD CONSTRAINT "historico_crise_registrado_por_fkey" FOREIGN KEY ("registrado_por") REFERENCES "profissional"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historico_familiar" ADD CONSTRAINT "historico_familiar_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "paciente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historico_familiar" ADD CONSTRAINT "historico_familiar_registrado_por_fkey" FOREIGN KEY ("registrado_por") REFERENCES "profissional"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paciente_situacao" ADD CONSTRAINT "paciente_situacao_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "paciente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paciente_situacao" ADD CONSTRAINT "paciente_situacao_profissional_id_fkey" FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paciente_status_tratamento" ADD CONSTRAINT "paciente_status_tratamento_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "paciente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paciente_status_tratamento" ADD CONSTRAINT "paciente_status_tratamento_profissional_id_fkey" FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pts" ADD CONSTRAINT "pts_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "paciente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pts_equipe" ADD CONSTRAINT "pts_equipe_pts_id_fkey" FOREIGN KEY ("pts_id") REFERENCES "pts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pts_equipe" ADD CONSTRAINT "pts_equipe_profissional_id_fkey" FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pts_atualizacao" ADD CONSTRAINT "pts_atualizacao_pts_id_fkey" FOREIGN KEY ("pts_id") REFERENCES "pts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pts_atualizacao" ADD CONSTRAINT "pts_atualizacao_profissional_id_fkey" FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "disponibilidade_profissional" ADD CONSTRAINT "disponibilidade_profissional_profissional_id_fkey" FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agendamento" ADD CONSTRAINT "agendamento_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agendamento" ADD CONSTRAINT "agendamento_profissional_id_fkey" FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agendamento" ADD CONSTRAINT "agendamento_tipo_id_fkey" FOREIGN KEY ("tipo_id") REFERENCES "tipo_atendimento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agendamento" ADD CONSTRAINT "agendamento_criado_por_fkey" FOREIGN KEY ("criado_por") REFERENCES "profissional"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agendamento" ADD CONSTRAINT "agendamento_remarcado_de_id_fkey" FOREIGN KEY ("remarcado_de_id") REFERENCES "agendamento"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atendimento" ADD CONSTRAINT "atendimento_agendamento_id_fkey" FOREIGN KEY ("agendamento_id") REFERENCES "agendamento"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atendimento" ADD CONSTRAINT "atendimento_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atendimento" ADD CONSTRAINT "atendimento_profissional_id_fkey" FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atendimento" ADD CONSTRAINT "atendimento_tipo_id_fkey" FOREIGN KEY ("tipo_id") REFERENCES "tipo_atendimento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paciente_medicamento" ADD CONSTRAINT "paciente_medicamento_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "paciente"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paciente_medicamento" ADD CONSTRAINT "paciente_medicamento_medicamento_id_fkey" FOREIGN KEY ("medicamento_id") REFERENCES "medicamento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paciente_medicamento" ADD CONSTRAINT "paciente_medicamento_prescritor_id_fkey" FOREIGN KEY ("prescritor_id") REFERENCES "profissional"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "retirada_medicamento" ADD CONSTRAINT "retirada_medicamento_paciente_medicamento_id_fkey" FOREIGN KEY ("paciente_medicamento_id") REFERENCES "paciente_medicamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "log_acesso_prontuario" ADD CONSTRAINT "log_acesso_prontuario_profissional_id_fkey" FOREIGN KEY ("profissional_id") REFERENCES "profissional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "log_acesso_prontuario" ADD CONSTRAINT "log_acesso_prontuario_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "paciente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Índices funcionais e parciais
CREATE INDEX idx_paciente_nome ON paciente (lower(nome));
CREATE UNIQUE INDEX uq_pts_ativo ON pts(paciente_id) WHERE ativo;
CREATE UNIQUE INDEX uq_agenda_profissional_horario
    ON agendamento (profissional_id, data_hora)
    WHERE status IN ('agendado','confirmado');

-- Views do sistema do CAPS
CREATE VIEW v_resumo_paciente AS
SELECT
    p.id AS paciente_id,
    p.numero_prontuario,
    p.nome,
    s.estado AS situacao_atual,
    s.data_avaliacao AS situacao_em,
    s.retorno_sugerido_em,
    (SELECT max(a.data_hora) FROM atendimento a WHERE a.paciente_id = p.id) AS ultimo_atendimento,
    (SELECT count(*) FROM historico_crise h WHERE h.paciente_id = p.id) AS total_crises
FROM paciente p
LEFT JOIN LATERAL (
    SELECT ps.estado, ps.data_avaliacao, ps.retorno_sugerido_em
    FROM paciente_situacao ps
    WHERE ps.paciente_id = p.id
    ORDER BY ps.data_avaliacao DESC
    LIMIT 1
) s ON TRUE;

CREATE VIEW v_faltas_sem_remarcacao AS
SELECT ag.*
FROM agendamento ag
WHERE ag.status = 'faltou'
  AND NOT EXISTS (SELECT 1 FROM agendamento r WHERE r.remarcado_de_id = ag.id);
