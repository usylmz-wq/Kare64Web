-- SQL Server'da UNIQUE kolonda yalnızca bir NULL olabilir.
-- Bu indeksler "boş olmayan değerler benzersiz olsun, NULL'lar serbest" kuralını sağlar.
--
-- NASIL EKLENİR (ilk migration'dan SONRA):
--   1) npx prisma migrate dev --create-only --name filtered_unique
--   2) Oluşan prisma/migrations/..._filtered_unique/migration.sql dosyasının
--      içine aşağıdaki iki satırı yapıştır
--   3) npx prisma migrate dev

CREATE UNIQUE NONCLUSTERED INDEX [User_email_unique_notnull]
  ON [dbo].[User]([email]) WHERE [email] IS NOT NULL;

CREATE UNIQUE NONCLUSTERED INDEX [Puzzle_externalId_unique_notnull]
  ON [dbo].[Puzzle]([externalId]) WHERE [externalId] IS NOT NULL;
