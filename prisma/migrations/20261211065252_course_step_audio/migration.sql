BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[CourseStep] ADD [audioMarks] VARCHAR(1000) NOT NULL CONSTRAINT [CourseStep_audioMarks_df] DEFAULT '',
[audioName] NVARCHAR(200);

-- AlterTable
ALTER TABLE [dbo].[LearnWorld] DROP CONSTRAINT [LearnWorld_icon_df];
ALTER TABLE [dbo].[LearnWorld] ADD CONSTRAINT [LearnWorld_icon_df] DEFAULT '♟' FOR [icon];

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
