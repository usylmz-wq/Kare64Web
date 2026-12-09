BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[LearnWorld] DROP CONSTRAINT [LearnWorld_icon_df];
ALTER TABLE [dbo].[LearnWorld] ADD CONSTRAINT [LearnWorld_icon_df] DEFAULT '♟' FOR [icon];

-- AlterTable
ALTER TABLE [dbo].[Lesson] ADD [courseLessonId] NVARCHAR(1000);

-- CreateTable
CREATE TABLE [dbo].[Course] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [title] NVARCHAR(200) NOT NULL,
    [description] NVARCHAR(1000),
    [order] INT NOT NULL CONSTRAINT [Course_order_df] DEFAULT 0,
    [createdById] NVARCHAR(1000) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Course_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Course_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[CourseLesson] (
    [id] NVARCHAR(1000) NOT NULL,
    [courseId] NVARCHAR(1000) NOT NULL,
    [title] NVARCHAR(200) NOT NULL,
    [description] NVARCHAR(2000),
    [order] INT NOT NULL CONSTRAINT [CourseLesson_order_df] DEFAULT 0,
    CONSTRAINT [CourseLesson_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[CourseStep] (
    [id] NVARCHAR(1000) NOT NULL,
    [courseLessonId] NVARCHAR(1000) NOT NULL,
    [order] INT NOT NULL CONSTRAINT [CourseStep_order_df] DEFAULT 0,
    [type] VARCHAR(20) NOT NULL,
    [title] NVARCHAR(200) NOT NULL,
    [text] NVARCHAR(max),
    [fen] VARCHAR(100) NOT NULL,
    [moves] VARCHAR(1000) NOT NULL CONSTRAINT [CourseStep_moves_df] DEFAULT '',
    CONSTRAINT [CourseStep_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Course_clubId_order_idx] ON [dbo].[Course]([clubId], [order]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [CourseLesson_courseId_order_idx] ON [dbo].[CourseLesson]([courseId], [order]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [CourseStep_courseLessonId_order_idx] ON [dbo].[CourseStep]([courseLessonId], [order]);

-- AddForeignKey
ALTER TABLE [dbo].[Lesson] ADD CONSTRAINT [Lesson_courseLessonId_fkey] FOREIGN KEY ([courseLessonId]) REFERENCES [dbo].[CourseLesson]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Course] ADD CONSTRAINT [Course_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Course] ADD CONSTRAINT [Course_createdById_fkey] FOREIGN KEY ([createdById]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[CourseLesson] ADD CONSTRAINT [CourseLesson_courseId_fkey] FOREIGN KEY ([courseId]) REFERENCES [dbo].[Course]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[CourseStep] ADD CONSTRAINT [CourseStep_courseLessonId_fkey] FOREIGN KEY ([courseLessonId]) REFERENCES [dbo].[CourseLesson]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
