BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[Assignment] ADD [timeLimitMin] INT;

-- AlterTable
ALTER TABLE [dbo].[LearnWorld] DROP CONSTRAINT [LearnWorld_icon_df];
ALTER TABLE [dbo].[LearnWorld] ADD CONSTRAINT [LearnWorld_icon_df] DEFAULT '♟' FOR [icon];

-- CreateTable
CREATE TABLE [dbo].[ExamAttempt] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [assignmentId] NVARCHAR(1000) NOT NULL,
    [userId] NVARCHAR(1000) NOT NULL,
    [current] INT NOT NULL CONSTRAINT [ExamAttempt_current_df] DEFAULT 0,
    [results] VARCHAR(100) NOT NULL CONSTRAINT [ExamAttempt_results_df] DEFAULT '',
    [score] INT NOT NULL CONSTRAINT [ExamAttempt_score_df] DEFAULT 0,
    [startedAt] DATETIME2 NOT NULL CONSTRAINT [ExamAttempt_startedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [endsAt] DATETIME2 NOT NULL,
    [finishedAt] DATETIME2,
    CONSTRAINT [ExamAttempt_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [ExamAttempt_assignmentId_userId_key] UNIQUE NONCLUSTERED ([assignmentId],[userId])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [ExamAttempt_clubId_idx] ON [dbo].[ExamAttempt]([clubId]);

-- AddForeignKey
ALTER TABLE [dbo].[ExamAttempt] ADD CONSTRAINT [ExamAttempt_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[ExamAttempt] ADD CONSTRAINT [ExamAttempt_assignmentId_fkey] FOREIGN KEY ([assignmentId]) REFERENCES [dbo].[Assignment]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[ExamAttempt] ADD CONSTRAINT [ExamAttempt_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
