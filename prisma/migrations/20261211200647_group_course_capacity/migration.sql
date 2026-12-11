BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[Group] ADD [capacity] INT,
[isActive] BIT NOT NULL CONSTRAINT [Group_isActive_df] DEFAULT 1;

-- AlterTable
ALTER TABLE [dbo].[LearnWorld] DROP CONSTRAINT [LearnWorld_icon_df];
ALTER TABLE [dbo].[LearnWorld] ADD CONSTRAINT [LearnWorld_icon_df] DEFAULT '♟' FOR [icon];

-- CreateTable
CREATE TABLE [dbo].[GroupCourse] (
    [groupId] NVARCHAR(1000) NOT NULL,
    [courseId] NVARCHAR(1000) NOT NULL,
    [isPrimary] BIT NOT NULL CONSTRAINT [GroupCourse_isPrimary_df] DEFAULT 0,
    [assignedAt] DATETIME2 NOT NULL CONSTRAINT [GroupCourse_assignedAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [GroupCourse_pkey] PRIMARY KEY CLUSTERED ([groupId],[courseId])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [GroupCourse_courseId_idx] ON [dbo].[GroupCourse]([courseId]);

-- AddForeignKey
ALTER TABLE [dbo].[GroupCourse] ADD CONSTRAINT [GroupCourse_groupId_fkey] FOREIGN KEY ([groupId]) REFERENCES [dbo].[Group]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[GroupCourse] ADD CONSTRAINT [GroupCourse_courseId_fkey] FOREIGN KEY ([courseId]) REFERENCES [dbo].[Course]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
