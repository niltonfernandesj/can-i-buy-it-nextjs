-- Famílias (M49, Design §39.3): primeira de duas partes.
--
-- A família dos dados que já existem vem antes de tudo, porque as colunas novas
-- apontam para ela. O DEFAULT de "familiaId" é temporário: a migration roda com a
-- versão anterior ainda no ar, e sem ele essa versão deixaria de gravar. Sai na
-- Task 185, quando nenhuma versão no ar depender dele.

-- CreateTable
CREATE TABLE "Familia" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Familia_pkey" PRIMARY KEY ("id")
);

INSERT INTO "Familia" ("id", "nome") VALUES ('familia-principal', 'Minha família');

-- DropForeignKey
ALTER TABLE "Transacao" DROP CONSTRAINT "Transacao_categoriaId_fkey";

-- DropForeignKey
ALTER TABLE "Transacao" DROP CONSTRAINT "Transacao_contaId_fkey";

-- DropForeignKey
ALTER TABLE "Transacao" DROP CONSTRAINT "Transacao_contaInvestimentoId_fkey";

-- DropForeignKey
ALTER TABLE "ValorPadrao" DROP CONSTRAINT "ValorPadrao_categoriaId_fkey";

-- DropForeignKey
ALTER TABLE "ValorPadrao" DROP CONSTRAINT "ValorPadrao_contaId_fkey";

-- DropForeignKey
ALTER TABLE "ConsolidacaoDespesaPadrao" DROP CONSTRAINT "ConsolidacaoDespesaPadrao_valorPadraoId_fkey";

-- DropForeignKey
ALTER TABLE "ConsolidacaoDespesaPadrao" DROP CONSTRAINT "ConsolidacaoDespesaPadrao_transacaoId_fkey";

-- DropForeignKey
ALTER TABLE "Ativo" DROP CONSTRAINT "Ativo_contaId_fkey";

-- DropForeignKey
ALTER TABLE "MovimentoInvestimento" DROP CONSTRAINT "MovimentoInvestimento_contaId_fkey";

-- DropForeignKey
ALTER TABLE "LiquidacaoAtivo" DROP CONSTRAINT "LiquidacaoAtivo_ativoId_fkey";

-- DropIndex
DROP INDEX "Categoria_nome_key";

-- AlterTable
ALTER TABLE "Categoria" ADD COLUMN     "familiaId" TEXT NOT NULL DEFAULT 'familia-principal';

-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN     "familiaId" TEXT NOT NULL DEFAULT 'familia-principal';

-- AlterTable
ALTER TABLE "Conta" ADD COLUMN     "familiaId" TEXT NOT NULL DEFAULT 'familia-principal';

-- AlterTable
ALTER TABLE "Transacao" ADD COLUMN     "familiaId" TEXT NOT NULL DEFAULT 'familia-principal';

-- AlterTable
ALTER TABLE "ValorPadrao" ADD COLUMN     "familiaId" TEXT NOT NULL DEFAULT 'familia-principal';

-- AlterTable
ALTER TABLE "ConsolidacaoDespesaPadrao" ADD COLUMN     "familiaId" TEXT NOT NULL DEFAULT 'familia-principal';

-- AlterTable
ALTER TABLE "Ativo" ADD COLUMN     "familiaId" TEXT NOT NULL DEFAULT 'familia-principal';

-- AlterTable
ALTER TABLE "MovimentoInvestimento" ADD COLUMN     "familiaId" TEXT NOT NULL DEFAULT 'familia-principal';

-- AlterTable
ALTER TABLE "LiquidacaoAtivo" ADD COLUMN     "familiaId" TEXT NOT NULL DEFAULT 'familia-principal';

-- CreateIndex
CREATE UNIQUE INDEX "Categoria_id_familiaId_key" ON "Categoria"("id", "familiaId");

-- CreateIndex
CREATE UNIQUE INDEX "Categoria_familiaId_nome_key" ON "Categoria"("familiaId", "nome");

-- CreateIndex
CREATE INDEX "Usuario_familiaId_idx" ON "Usuario"("familiaId");

-- CreateIndex
CREATE INDEX "Conta_familiaId_idx" ON "Conta"("familiaId");

-- CreateIndex
CREATE UNIQUE INDEX "Conta_id_familiaId_key" ON "Conta"("id", "familiaId");

-- CreateIndex
CREATE INDEX "Transacao_familiaId_idx" ON "Transacao"("familiaId");

-- CreateIndex
CREATE UNIQUE INDEX "Transacao_id_familiaId_key" ON "Transacao"("id", "familiaId");

-- CreateIndex
CREATE INDEX "ValorPadrao_familiaId_idx" ON "ValorPadrao"("familiaId");

-- CreateIndex
CREATE UNIQUE INDEX "ValorPadrao_id_familiaId_key" ON "ValorPadrao"("id", "familiaId");

-- CreateIndex
CREATE INDEX "ConsolidacaoDespesaPadrao_familiaId_idx" ON "ConsolidacaoDespesaPadrao"("familiaId");

-- CreateIndex
CREATE UNIQUE INDEX "ConsolidacaoDespesaPadrao_transacaoId_familiaId_key" ON "ConsolidacaoDespesaPadrao"("transacaoId", "familiaId");

-- CreateIndex
CREATE INDEX "Ativo_familiaId_idx" ON "Ativo"("familiaId");

-- CreateIndex
CREATE UNIQUE INDEX "Ativo_id_familiaId_key" ON "Ativo"("id", "familiaId");

-- CreateIndex
CREATE INDEX "MovimentoInvestimento_familiaId_idx" ON "MovimentoInvestimento"("familiaId");

-- CreateIndex
CREATE INDEX "LiquidacaoAtivo_familiaId_idx" ON "LiquidacaoAtivo"("familiaId");

-- AddForeignKey
ALTER TABLE "Categoria" ADD CONSTRAINT "Categoria_familiaId_fkey" FOREIGN KEY ("familiaId") REFERENCES "Familia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_familiaId_fkey" FOREIGN KEY ("familiaId") REFERENCES "Familia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conta" ADD CONSTRAINT "Conta_familiaId_fkey" FOREIGN KEY ("familiaId") REFERENCES "Familia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transacao" ADD CONSTRAINT "Transacao_familiaId_fkey" FOREIGN KEY ("familiaId") REFERENCES "Familia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transacao" ADD CONSTRAINT "Transacao_categoriaId_familiaId_fkey" FOREIGN KEY ("categoriaId", "familiaId") REFERENCES "Categoria"("id", "familiaId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transacao" ADD CONSTRAINT "Transacao_contaId_familiaId_fkey" FOREIGN KEY ("contaId", "familiaId") REFERENCES "Conta"("id", "familiaId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transacao" ADD CONSTRAINT "Transacao_contaInvestimentoId_familiaId_fkey" FOREIGN KEY ("contaInvestimentoId", "familiaId") REFERENCES "Conta"("id", "familiaId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ValorPadrao" ADD CONSTRAINT "ValorPadrao_familiaId_fkey" FOREIGN KEY ("familiaId") REFERENCES "Familia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ValorPadrao" ADD CONSTRAINT "ValorPadrao_categoriaId_familiaId_fkey" FOREIGN KEY ("categoriaId", "familiaId") REFERENCES "Categoria"("id", "familiaId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ValorPadrao" ADD CONSTRAINT "ValorPadrao_contaId_familiaId_fkey" FOREIGN KEY ("contaId", "familiaId") REFERENCES "Conta"("id", "familiaId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsolidacaoDespesaPadrao" ADD CONSTRAINT "ConsolidacaoDespesaPadrao_familiaId_fkey" FOREIGN KEY ("familiaId") REFERENCES "Familia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsolidacaoDespesaPadrao" ADD CONSTRAINT "ConsolidacaoDespesaPadrao_valorPadraoId_familiaId_fkey" FOREIGN KEY ("valorPadraoId", "familiaId") REFERENCES "ValorPadrao"("id", "familiaId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsolidacaoDespesaPadrao" ADD CONSTRAINT "ConsolidacaoDespesaPadrao_transacaoId_familiaId_fkey" FOREIGN KEY ("transacaoId", "familiaId") REFERENCES "Transacao"("id", "familiaId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ativo" ADD CONSTRAINT "Ativo_familiaId_fkey" FOREIGN KEY ("familiaId") REFERENCES "Familia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ativo" ADD CONSTRAINT "Ativo_contaId_familiaId_fkey" FOREIGN KEY ("contaId", "familiaId") REFERENCES "Conta"("id", "familiaId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimentoInvestimento" ADD CONSTRAINT "MovimentoInvestimento_familiaId_fkey" FOREIGN KEY ("familiaId") REFERENCES "Familia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MovimentoInvestimento" ADD CONSTRAINT "MovimentoInvestimento_contaId_familiaId_fkey" FOREIGN KEY ("contaId", "familiaId") REFERENCES "Conta"("id", "familiaId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LiquidacaoAtivo" ADD CONSTRAINT "LiquidacaoAtivo_familiaId_fkey" FOREIGN KEY ("familiaId") REFERENCES "Familia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LiquidacaoAtivo" ADD CONSTRAINT "LiquidacaoAtivo_ativoId_familiaId_fkey" FOREIGN KEY ("ativoId", "familiaId") REFERENCES "Ativo"("id", "familiaId") ON DELETE CASCADE ON UPDATE CASCADE;

