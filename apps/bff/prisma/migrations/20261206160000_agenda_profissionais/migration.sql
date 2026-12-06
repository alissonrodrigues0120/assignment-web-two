-- Agenda: tipo de atendimento ligado à função, sala/observação no agendamento
-- e índice para buscar a escala de um profissional por dia da semana.

-- AlterTable
ALTER TABLE "tipo_atendimento" ADD COLUMN     "funcao_id" SMALLINT;

-- AlterTable
ALTER TABLE "agendamento" ADD COLUMN     "observacao" TEXT,
ADD COLUMN     "sala" VARCHAR(30);

-- CreateIndex
CREATE INDEX "idx_disponibilidade_profissional_dia" ON "disponibilidade_profissional"("profissional_id", "dia_semana");

-- AddForeignKey
ALTER TABLE "tipo_atendimento" ADD CONSTRAINT "tipo_atendimento_funcao_id_fkey" FOREIGN KEY ("funcao_id") REFERENCES "funcao_profissional"("id") ON DELETE SET NULL ON UPDATE CASCADE;
