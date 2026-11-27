BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[LearnWorld] DROP CONSTRAINT [LearnWorld_icon_df];
ALTER TABLE [dbo].[LearnWorld] ADD CONSTRAINT [LearnWorld_icon_df] DEFAULT '♟' FOR [icon];

-- AlterTable
ALTER TABLE [dbo].[Tournament] ADD [isPublic] BIT NOT NULL CONSTRAINT [Tournament_isPublic_df] DEFAULT 0,
[publicNote] NVARCHAR(2000),
[showFullNames] BIT NOT NULL CONSTRAINT [Tournament_showFullNames_df] DEFAULT 0;

-- AlterTable
ALTER TABLE [dbo].[User] ADD [guestClubName] NVARCHAR(200),
[guestOfClubId] NVARCHAR(1000),
[isGuest] BIT NOT NULL CONSTRAINT [User_isGuest_df] DEFAULT 0;

-- CreateTable
CREATE TABLE [dbo].[TournamentApplication] (
    [id] NVARCHAR(1000) NOT NULL,
    [tournamentId] NVARCHAR(1000) NOT NULL,
    [name] NVARCHAR(200) NOT NULL,
    [birthYear] INT,
    [clubName] NVARCHAR(200),
    [ukdRating] INT,
    [parentName] NVARCHAR(200),
    [phone] VARCHAR(30) NOT NULL,
    [email] NVARCHAR(255),
    [kvkkConsent] BIT NOT NULL CONSTRAINT [TournamentApplication_kvkkConsent_df] DEFAULT 0,
    [status] VARCHAR(20) NOT NULL CONSTRAINT [TournamentApplication_status_df] DEFAULT 'PENDING',
    [guestUserId] NVARCHAR(1000),
    [ip] VARCHAR(64),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [TournamentApplication_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [TournamentApplication_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [TournamentApplication_tournamentId_status_idx] ON [dbo].[TournamentApplication]([tournamentId], [status]);

-- AddForeignKey
ALTER TABLE [dbo].[User] ADD CONSTRAINT [User_guestOfClubId_fkey] FOREIGN KEY ([guestOfClubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[TournamentApplication] ADD CONSTRAINT [TournamentApplication_tournamentId_fkey] FOREIGN KEY ([tournamentId]) REFERENCES [dbo].[Tournament]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
