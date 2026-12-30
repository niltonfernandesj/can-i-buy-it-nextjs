-- Famílias (M49, Design §39.3): segunda de duas partes.
--
-- Sem o DEFAULT, uma gravação que esqueça a família falha, em vez de cair em
-- silêncio na primeira. A versão no ar durante o deploy já informa a família em
-- tudo, menos ao criar usuário, que falha até o fim do build.

ALTER TABLE "Usuario" ALTER COLUMN "familiaId" DROP DEFAULT;
ALTER TABLE "Conta" ALTER COLUMN "familiaId" DROP DEFAULT;
ALTER TABLE "Categoria" ALTER COLUMN "familiaId" DROP DEFAULT;
ALTER TABLE "Transacao" ALTER COLUMN "familiaId" DROP DEFAULT;
ALTER TABLE "ValorPadrao" ALTER COLUMN "familiaId" DROP DEFAULT;
ALTER TABLE "ConsolidacaoDespesaPadrao" ALTER COLUMN "familiaId" DROP DEFAULT;
ALTER TABLE "Ativo" ALTER COLUMN "familiaId" DROP DEFAULT;
ALTER TABLE "MovimentoInvestimento" ALTER COLUMN "familiaId" DROP DEFAULT;
ALTER TABLE "LiquidacaoAtivo" ALTER COLUMN "familiaId" DROP DEFAULT;
