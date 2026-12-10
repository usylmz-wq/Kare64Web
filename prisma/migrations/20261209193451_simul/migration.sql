BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[Game] ADD [simulId] NVARCHAR(1000);

-- AlterTable
ALTER TABLE [dbo].[LearnWorld] DROP CONSTRAINT [LearnWorld_icon_df];
ALTER TABLE [dbo].[LearnWorld] ADD CONSTRAINT [LearnWorld_icon_df] DEFAULT '♟' FOR [icon];

-- CreateTable
CREATE TABLE [dbo].[Simul] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [name] NVARCHAR(200) NOT NULL,
    [hostId] NVARCHAR(1000) NOT NULL,
    [hostColor] VARCHAR(1) NOT NULL,
    [status] VARCHAR(20) NOT NULL CONSTRAINT [Simul_status_df] DEFAULT 'ACTIVE',
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Simul_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [endedAt] DATETIME2,
    CONSTRAINT [Simul_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Simul_clubId_status_idx] ON [dbo].[Simul]([clubId], [status]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Game_simulId_idx] ON [dbo].[Game]([simulId]);

-- AddForeignKey
ALTER TABLE [dbo].[Game] ADD CONSTRAINT [Game_simulId_fkey] FOREIGN KEY ([simulId]) REFERENCES [dbo].[Simul]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Simul] ADD CONSTRAINT [Simul_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Simul] ADD CONSTRAINT [Simul_hostId_fkey] FOREIGN KEY ([hostId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
