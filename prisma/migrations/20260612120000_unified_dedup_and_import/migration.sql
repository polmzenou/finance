-- Dédoublonnage unifié (API + import) : externalId unique par utilisateur.
DROP INDEX "Transaction_bankAccountId_externalId_key";

CREATE UNIQUE INDEX "Transaction_userId_externalId_key" ON "Transaction"("userId", "externalId");
