BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[LearnWorld] DROP CONSTRAINT [LearnWorld_icon_df];
ALTER TABLE [dbo].[LearnWorld] ADD CONSTRAINT [LearnWorld_icon_df] DEFAULT '♟' FOR [icon];

-- CreateTable
CREATE TABLE [dbo].[Opening] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [name] NVARCHAR(200) NOT NULL,
    [color] VARCHAR(1) NOT NULL,
    [description] NVARCHAR(1000),
    [createdById] NVARCHAR(1000) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Opening_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Opening_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[OpeningLine] (
    [id] NVARCHAR(1000) NOT NULL,
    [openingId] NVARCHAR(1000) NOT NULL,
    [moves] VARCHAR(1000) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [OpeningLine_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [OpeningLine_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Opening_clubId_idx] ON [dbo].[Opening]([clubId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [OpeningLine_openingId_idx] ON [dbo].[OpeningLine]([openingId]);

-- AddForeignKey
ALTER TABLE [dbo].[Opening] ADD CONSTRAINT [Opening_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Opening] ADD CONSTRAINT [Opening_createdById_fkey] FOREIGN KEY ([createdById]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[OpeningLine] ADD CONSTRAINT [OpeningLine_openingId_fkey] FOREIGN KEY ([openingId]) REFERENCES [dbo].[Opening]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
