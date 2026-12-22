-- Só acrescenta: a versão anterior do app continua funcionando durante a troca.

-- Antes, a cor verde indicava categoria de receita. O backfill usa essa convenção e
-- também reconhece categorias de outra cor que só têm receitas lançadas.
ALTER TABLE "Category" ADD COLUMN "type" TEXT NOT NULL DEFAULT 'expense';
UPDATE "Category" c SET "type" = 'income'
WHERE LOWER(c."color") = '#22c55e'
   OR (
     EXISTS (SELECT 1 FROM "Transaction" t WHERE t."categoryId" = c."id" AND t."type" = 'income')
     AND NOT EXISTS (SELECT 1 FROM "Transaction" t WHERE t."categoryId" = c."id" AND t."type" = 'expense')
   );

-- CreateTable
CREATE TABLE "SettlementPayment" (
    "id" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "coupleId" TEXT NOT NULL,
    "fromUserId" TEXT NOT NULL,
    "toUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SettlementPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RateLimit" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "resetAt" BIGINT NOT NULL,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "SettlementPayment_coupleId_month_idx" ON "SettlementPayment"("coupleId", "month");

-- CreateIndex
CREATE INDEX "RateLimit_resetAt_idx" ON "RateLimit"("resetAt");

-- AddForeignKey
ALTER TABLE "SettlementPayment" ADD CONSTRAINT "SettlementPayment_coupleId_fkey" FOREIGN KEY ("coupleId") REFERENCES "Couple"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SettlementPayment" ADD CONSTRAINT "SettlementPayment_fromUserId_fkey" FOREIGN KEY ("fromUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SettlementPayment" ADD CONSTRAINT "SettlementPayment_toUserId_fkey" FOREIGN KEY ("toUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
