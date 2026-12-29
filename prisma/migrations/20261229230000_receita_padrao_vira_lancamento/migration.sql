-- AlterTable
ALTER TABLE "ValorPadrao" ADD COLUMN     "anoFim" INTEGER,
ADD COLUMN     "anoInicio" INTEGER,
ADD COLUMN     "contaId" TEXT,
ADD COLUMN     "diaDoMes" INTEGER,
ADD COLUMN     "mesFim" INTEGER,
ADD COLUMN     "mesInicio" INTEGER;

-- CreateIndex
CREATE INDEX "ValorPadrao_contaId_idx" ON "ValorPadrao"("contaId");

-- AddForeignKey
ALTER TABLE "ValorPadrao" ADD CONSTRAINT "ValorPadrao_contaId_fkey" FOREIGN KEY ("contaId") REFERENCES "Conta"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

