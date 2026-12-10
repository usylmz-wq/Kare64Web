BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[Assignment] ADD [courseLessonId] NVARCHAR(1000);

-- AlterTable
ALTER TABLE [dbo].[LearnWorld] DROP CONSTRAINT [LearnWorld_icon_df];
ALTER TABLE [dbo].[LearnWorld] ADD CONSTRAINT [LearnWorld_icon_df] DEFAULT '♟' FOR [icon];

-- CreateTable
CREATE TABLE [dbo].[CourseStepDone] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [userId] NVARCHAR(1000) NOT NULL,
    [stepId] NVARCHAR(1000) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [CourseStepDone_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [CourseStepDone_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [CourseStepDone_userId_stepId_key] UNIQUE NONCLUSTERED ([userId],[stepId])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [CourseStepDone_clubId_idx] ON [dbo].[CourseStepDone]([clubId]);

-- AddForeignKey
ALTER TABLE [dbo].[Assignment] ADD CONSTRAINT [Assignment_courseLessonId_fkey] FOREIGN KEY ([courseLessonId]) REFERENCES [dbo].[CourseLesson]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[CourseStepDone] ADD CONSTRAINT [CourseStepDone_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[CourseStepDone] ADD CONSTRAINT [CourseStepDone_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[CourseStepDone] ADD CONSTRAINT [CourseStepDone_stepId_fkey] FOREIGN KEY ([stepId]) REFERENCES [dbo].[CourseStep]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
