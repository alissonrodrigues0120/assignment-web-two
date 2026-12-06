-- AlterEnum: "não estudou" passa a ser um valor próprio (antes virava null = não informado)
ALTER TYPE "EscolaridadeNivel" ADD VALUE 'NE';

-- AlterTable: descrição livre do gênero quando identidade_genero = 'outro'
ALTER TABLE "paciente" ADD COLUMN "identidade_genero_descricao" VARCHAR(80);
