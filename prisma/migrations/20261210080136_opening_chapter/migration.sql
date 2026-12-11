BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[LearnWorld] DROP CONSTRAINT [LearnWorld_icon_df];
ALTER TABLE [dbo].[LearnWorld] ADD CONSTRAINT [LearnWorld_icon_df] DEFAULT '♟' FOR [icon];

-- CreateTable
CREATE TABLE [dbo].[OpeningChapter] (
    [id] NVARCHAR(1000) NOT NULL,
    [openingId] NVARCHAR(1000) NOT NULL,
    [title] NVARCHAR(200) NOT NULL,
    [kind] VARCHAR(20) NOT NULL CONSTRAINT [OpeningChapter_kind_df] DEFAULT 'VARIANT',
    [moves] VARCHAR(4000) NOT NULL,
    [comments] NVARCHAR(max) NOT NULL,
    [stars] VARCHAR(500) NOT NULL CONSTRAINT [OpeningChapter_stars_df] DEFAULT '',
    [order] INT NOT NULL CONSTRAINT [OpeningChapter_order_df] DEFAULT 0,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [OpeningChapter_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [OpeningChapter_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [OpeningChapter_openingId_order_idx] ON [dbo].[OpeningChapter]([openingId], [order]);

-- AddForeignKey
ALTER TABLE [dbo].[OpeningChapter] ADD CONSTRAINT [OpeningChapter_openingId_fkey] FOREIGN KEY ([openingId]) REFERENCES [dbo].[Opening]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
