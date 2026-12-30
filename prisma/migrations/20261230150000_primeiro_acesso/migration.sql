-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN     "assistenteConcluidoEm" TIMESTAMP(3),
ADD COLUMN     "assistenteRascunho" JSONB,
ADD COLUMN     "passosDispensadosEm" TIMESTAMP(3),
ADD COLUMN     "senhaProvisoria" BOOLEAN NOT NULL DEFAULT false;

-- Quem já usa o app não vê o assistente nem os primeiros passos (spec-02 §43.1).
UPDATE "Usuario" SET "assistenteConcluidoEm" = CURRENT_TIMESTAMP, "passosDispensadosEm" = CURRENT_TIMESTAMP;
