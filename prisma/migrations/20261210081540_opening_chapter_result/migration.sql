BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[LearnWorld] DROP CONSTRAINT [LearnWorld_icon_df];
ALTER TABLE [dbo].[LearnWorld] ADD CONSTRAINT [LearnWorld_icon_df] DEFAULT '♟' FOR [icon];

-- CreateTable
CREATE TABLE [dbo].[OpeningChapterResult] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [userId] NVARCHAR(1000) NOT NULL,
    [chapterId] NVARCHAR(1000) NOT NULL,
    [found] INT NOT NULL,
    [total] INT NOT NULL,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [OpeningChapterResult_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [OpeningChapterResult_userId_chapterId_key] UNIQUE NONCLUSTERED ([userId],[chapterId])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [OpeningChapterResult_clubId_idx] ON [dbo].[OpeningChapterResult]([clubId]);

-- AddForeignKey
ALTER TABLE [dbo].[OpeningChapterResult] ADD CONSTRAINT [OpeningChapterResult_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[OpeningChapterResult] ADD CONSTRAINT [OpeningChapterResult_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[OpeningChapterResult] ADD CONSTRAINT [OpeningChapterResult_chapterId_fkey] FOREIGN KEY ([chapterId]) REFERENCES [dbo].[OpeningChapter]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
