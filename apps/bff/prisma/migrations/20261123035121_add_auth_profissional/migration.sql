-- AlterTable
ALTER TABLE "profissional" ADD COLUMN     "senha_hash" VARCHAR(255),
ADD COLUMN     "ultimo_acesso_em" TIMESTAMPTZ;

-- Sequência usada pelo back-end para gerar numero_prontuario sem conflito
CREATE SEQUENCE IF NOT EXISTS seq_numero_prontuario START WITH 1 INCREMENT BY 1;
