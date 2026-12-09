BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[LearnWorld] DROP CONSTRAINT [LearnWorld_icon_df];
ALTER TABLE [dbo].[LearnWorld] ADD CONSTRAINT [LearnWorld_icon_df] DEFAULT '♟' FOR [icon];

-- CreateTable
CREATE TABLE [dbo].[StarAward] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [studentId] NVARCHAR(1000) NOT NULL,
    [givenById] NVARCHAR(1000) NOT NULL,
    [reason] VARCHAR(20) NOT NULL,
    [note] NVARCHAR(200),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [StarAward_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [StarAward_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[MonthlyHonor] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [period] VARCHAR(7) NOT NULL,
    [studentId] NVARCHAR(1000) NOT NULL,
    [chosenById] NVARCHAR(1000) NOT NULL,
    [note] NVARCHAR(300),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [MonthlyHonor_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [MonthlyHonor_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [MonthlyHonor_clubId_period_key] UNIQUE NONCLUSTERED ([clubId],[period])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [StarAward_clubId_createdAt_idx] ON [dbo].[StarAward]([clubId], [createdAt]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [StarAward_clubId_studentId_idx] ON [dbo].[StarAward]([clubId], [studentId]);

-- AddForeignKey
ALTER TABLE [dbo].[StarAward] ADD CONSTRAINT [StarAward_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[StarAward] ADD CONSTRAINT [StarAward_studentId_fkey] FOREIGN KEY ([studentId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[StarAward] ADD CONSTRAINT [StarAward_givenById_fkey] FOREIGN KEY ([givenById]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[MonthlyHonor] ADD CONSTRAINT [MonthlyHonor_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[MonthlyHonor] ADD CONSTRAINT [MonthlyHonor_studentId_fkey] FOREIGN KEY ([studentId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[MonthlyHonor] ADD CONSTRAINT [MonthlyHonor_chosenById_fkey] FOREIGN KEY ([chosenById]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
