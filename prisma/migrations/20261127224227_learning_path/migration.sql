BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[Assignment] ADD [learnWorldId] NVARCHAR(1000);

-- CreateTable
CREATE TABLE [dbo].[LearnWorld] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000),
    [slug] VARCHAR(80) NOT NULL,
    [order] INT NOT NULL,
    [title] NVARCHAR(200) NOT NULL,
    [description] NVARCHAR(500),
    [icon] NVARCHAR(10) NOT NULL CONSTRAINT [LearnWorld_icon_df] DEFAULT '♟',
    [isPublished] BIT NOT NULL CONSTRAINT [LearnWorld_isPublished_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [LearnWorld_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [LearnWorld_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[LearnLevel] (
    [id] NVARCHAR(1000) NOT NULL,
    [worldId] NVARCHAR(1000) NOT NULL,
    [stage] INT NOT NULL,
    [order] INT NOT NULL,
    [type] VARCHAR(30) NOT NULL,
    [title] NVARCHAR(200) NOT NULL,
    [data] NVARCHAR(max) NOT NULL,
    [timeLimitSec] INT,
    CONSTRAINT [LearnLevel_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[LearnProgress] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [userId] NVARCHAR(1000) NOT NULL,
    [levelId] NVARCHAR(1000) NOT NULL,
    [stars] INT NOT NULL,
    [bestMs] INT,
    [attempts] INT NOT NULL CONSTRAINT [LearnProgress_attempts_df] DEFAULT 1,
    [completedAt] DATETIME2 NOT NULL CONSTRAINT [LearnProgress_completedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [LearnProgress_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [LearnProgress_clubId_userId_levelId_key] UNIQUE NONCLUSTERED ([clubId],[userId],[levelId])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [LearnWorld_clubId_order_idx] ON [dbo].[LearnWorld]([clubId], [order]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [LearnLevel_worldId_stage_order_idx] ON [dbo].[LearnLevel]([worldId], [stage], [order]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [LearnProgress_clubId_userId_idx] ON [dbo].[LearnProgress]([clubId], [userId]);

-- AddForeignKey
ALTER TABLE [dbo].[Assignment] ADD CONSTRAINT [Assignment_learnWorldId_fkey] FOREIGN KEY ([learnWorldId]) REFERENCES [dbo].[LearnWorld]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[LearnWorld] ADD CONSTRAINT [LearnWorld_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[LearnLevel] ADD CONSTRAINT [LearnLevel_worldId_fkey] FOREIGN KEY ([worldId]) REFERENCES [dbo].[LearnWorld]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[LearnProgress] ADD CONSTRAINT [LearnProgress_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[LearnProgress] ADD CONSTRAINT [LearnProgress_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[LearnProgress] ADD CONSTRAINT [LearnProgress_levelId_fkey] FOREIGN KEY ([levelId]) REFERENCES [dbo].[LearnLevel]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
