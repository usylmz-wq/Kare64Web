BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[LearnWorld] DROP CONSTRAINT [LearnWorld_icon_df];
ALTER TABLE [dbo].[LearnWorld] ADD CONSTRAINT [LearnWorld_icon_df] DEFAULT '♟' FOR [icon];

-- CreateTable
CREATE TABLE [dbo].[ReportNote] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [studentId] NVARCHAR(1000) NOT NULL,
    [authorId] NVARCHAR(1000) NOT NULL,
    [term] VARCHAR(10) NOT NULL,
    [text] NVARCHAR(2000) NOT NULL,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [ReportNote_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [ReportNote_clubId_studentId_term_key] UNIQUE NONCLUSTERED ([clubId],[studentId],[term])
);

-- AddForeignKey
ALTER TABLE [dbo].[ReportNote] ADD CONSTRAINT [ReportNote_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[ReportNote] ADD CONSTRAINT [ReportNote_studentId_fkey] FOREIGN KEY ([studentId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[ReportNote] ADD CONSTRAINT [ReportNote_authorId_fkey] FOREIGN KEY ([authorId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
