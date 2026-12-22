-- Valores em reais (double precision) viram centavos (integer).
-- A coluna muda de nome para que a versão antiga do app falhe, em vez de ler ou
-- gravar reais onde agora há centavos, no intervalo até a nova versão entrar no ar.
-- O arredondamento é feito em numeric: 0.29 * 100 em ponto flutuante dá 28.999999999999996.
ALTER TABLE "Transaction" ALTER COLUMN "amount" TYPE INTEGER USING ROUND("amount"::numeric * 100)::integer;
ALTER TABLE "Transaction" RENAME COLUMN "amount" TO "amountCents";

ALTER TABLE "Budget" ALTER COLUMN "limitAmount" TYPE INTEGER USING ROUND("limitAmount"::numeric * 100)::integer;
ALTER TABLE "Budget" RENAME COLUMN "limitAmount" TO "limitCents";

ALTER TABLE "Goal" ALTER COLUMN "targetAmount" TYPE INTEGER USING ROUND("targetAmount"::numeric * 100)::integer;
ALTER TABLE "Goal" RENAME COLUMN "targetAmount" TO "targetCents";
