BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[LearnWorld] DROP CONSTRAINT [LearnWorld_icon_df];
ALTER TABLE [dbo].[LearnWorld] ADD CONSTRAINT [LearnWorld_icon_df] DEFAULT '♟' FOR [icon];

-- AlterTable
ALTER TABLE [dbo].[Opening] ADD [level] VARCHAR(20) NOT NULL CONSTRAINT [Opening_level_df] DEFAULT 'BASIC';

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
