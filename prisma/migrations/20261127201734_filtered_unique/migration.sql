-- Boş olmayan değerler benzersiz, NULL'lar serbest (bkz. prisma/filtered-indexes.sql)

CREATE UNIQUE NONCLUSTERED INDEX [User_email_unique_notnull]
  ON [dbo].[User]([email]) WHERE [email] IS NOT NULL;

CREATE UNIQUE NONCLUSTERED INDEX [Puzzle_externalId_unique_notnull]
  ON [dbo].[Puzzle]([externalId]) WHERE [externalId] IS NOT NULL;
