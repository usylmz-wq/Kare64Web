BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[PuzzleRun] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [userId] NVARCHAR(1000) NOT NULL,
    [mode] VARCHAR(20) NOT NULL,
    [score] INT NOT NULL CONSTRAINT [PuzzleRun_score_df] DEFAULT 0,
    [mistakes] INT NOT NULL CONSTRAINT [PuzzleRun_mistakes_df] DEFAULT 0,
    [current] VARCHAR(50),
    [seen] NVARCHAR(max) NOT NULL CONSTRAINT [PuzzleRun_seen_df] DEFAULT '',
    [opponentId] NVARCHAR(1000),
    [duelId] VARCHAR(50),
    [won] BIT,
    [startedAt] DATETIME2 NOT NULL CONSTRAINT [PuzzleRun_startedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [endsAt] DATETIME2 NOT NULL,
    [endedAt] DATETIME2,
    CONSTRAINT [PuzzleRun_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [PuzzleRun_clubId_mode_score_idx] ON [dbo].[PuzzleRun]([clubId], [mode], [score]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [PuzzleRun_userId_startedAt_idx] ON [dbo].[PuzzleRun]([userId], [startedAt]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [PuzzleRun_duelId_idx] ON [dbo].[PuzzleRun]([duelId]);

-- AddForeignKey
ALTER TABLE [dbo].[PuzzleRun] ADD CONSTRAINT [PuzzleRun_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[PuzzleRun] ADD CONSTRAINT [PuzzleRun_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[PuzzleRun] ADD CONSTRAINT [PuzzleRun_opponentId_fkey] FOREIGN KEY ([opponentId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
