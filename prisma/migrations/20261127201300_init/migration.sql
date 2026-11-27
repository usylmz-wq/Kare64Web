BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[Club] (
    [id] NVARCHAR(1000) NOT NULL,
    [name] NVARCHAR(1000) NOT NULL,
    [slug] NVARCHAR(100) NOT NULL,
    [city] NVARCHAR(1000),
    [logoUrl] NVARCHAR(1000),
    [primaryColor] VARCHAR(20) NOT NULL CONSTRAINT [Club_primaryColor_df] DEFAULT '#1f2937',
    [timezone] VARCHAR(50) NOT NULL CONSTRAINT [Club_timezone_df] DEFAULT 'Europe/Istanbul',
    [defaultRating] INT NOT NULL CONSTRAINT [Club_defaultRating_df] DEFAULT 1200,
    [monthlyFee] DECIMAL(10,2),
    [settings] NVARCHAR(max) NOT NULL CONSTRAINT [Club_settings_df] DEFAULT '{}',
    [plan] VARCHAR(20) NOT NULL CONSTRAINT [Club_plan_df] DEFAULT 'TRIAL',
    [isActive] BIT NOT NULL CONSTRAINT [Club_isActive_df] DEFAULT 1,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Club_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Club_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Club_slug_key] UNIQUE NONCLUSTERED ([slug])
);

-- CreateTable
CREATE TABLE [dbo].[User] (
    [id] NVARCHAR(1000) NOT NULL,
    [username] NVARCHAR(50) NOT NULL,
    [email] NVARCHAR(255),
    [passwordHash] NVARCHAR(1000) NOT NULL,
    [name] NVARCHAR(200) NOT NULL,
    [birthYear] INT,
    [isSuperAdmin] BIT NOT NULL CONSTRAINT [User_isSuperAdmin_df] DEFAULT 0,
    [isActive] BIT NOT NULL CONSTRAINT [User_isActive_df] DEFAULT 1,
    [ukdRating] INT,
    [fideId] VARCHAR(20),
    [licenseNo] VARCHAR(50),
    [lichessUsername] NVARCHAR(50),
    [parentConsentAt] DATETIME2,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [User_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [User_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [User_username_key] UNIQUE NONCLUSTERED ([username])
);

-- CreateTable
CREATE TABLE [dbo].[ClubMember] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [userId] NVARCHAR(1000) NOT NULL,
    [role] VARCHAR(20) NOT NULL,
    [rating] INT NOT NULL CONSTRAINT [ClubMember_rating_df] DEFAULT 1200,
    [isActive] BIT NOT NULL CONSTRAINT [ClubMember_isActive_df] DEFAULT 1,
    [joinedAt] DATETIME2 NOT NULL CONSTRAINT [ClubMember_joinedAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [ClubMember_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [ClubMember_clubId_userId_key] UNIQUE NONCLUSTERED ([clubId],[userId])
);

-- CreateTable
CREATE TABLE [dbo].[ParentLink] (
    [parentId] NVARCHAR(1000) NOT NULL,
    [studentId] NVARCHAR(1000) NOT NULL,
    CONSTRAINT [ParentLink_pkey] PRIMARY KEY CLUSTERED ([parentId],[studentId])
);

-- CreateTable
CREATE TABLE [dbo].[Group] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [name] NVARCHAR(200) NOT NULL,
    [level] NVARCHAR(100),
    [description] NVARCHAR(max),
    [coachId] NVARCHAR(1000),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Group_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Group_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[GroupMember] (
    [groupId] NVARCHAR(1000) NOT NULL,
    [userId] NVARCHAR(1000) NOT NULL,
    [joinedAt] DATETIME2 NOT NULL CONSTRAINT [GroupMember_joinedAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [GroupMember_pkey] PRIMARY KEY CLUSTERED ([groupId],[userId])
);

-- CreateTable
CREATE TABLE [dbo].[Lesson] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [groupId] NVARCHAR(1000) NOT NULL,
    [startsAt] DATETIME2 NOT NULL,
    [durationMin] INT NOT NULL CONSTRAINT [Lesson_durationMin_df] DEFAULT 90,
    [topic] NVARCHAR(1000),
    [notes] NVARCHAR(max),
    CONSTRAINT [Lesson_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Attendance] (
    [lessonId] NVARCHAR(1000) NOT NULL,
    [studentId] NVARCHAR(1000) NOT NULL,
    [status] VARCHAR(20) NOT NULL,
    [note] NVARCHAR(1000),
    CONSTRAINT [Attendance_pkey] PRIMARY KEY CLUSTERED ([lessonId],[studentId])
);

-- CreateTable
CREATE TABLE [dbo].[Assignment] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [title] NVARCHAR(300) NOT NULL,
    [description] NVARCHAR(max),
    [type] VARCHAR(20) NOT NULL CONSTRAINT [Assignment_type_df] DEFAULT 'HOMEWORK',
    [dueAt] DATETIME2,
    [maxScore] INT,
    [fileUrl] NVARCHAR(1000),
    [groupId] NVARCHAR(1000),
    [createdById] NVARCHAR(1000) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Assignment_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Assignment_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Submission] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [assignmentId] NVARCHAR(1000) NOT NULL,
    [studentId] NVARCHAR(1000) NOT NULL,
    [content] NVARCHAR(max),
    [pgn] NVARCHAR(max),
    [fileUrl] NVARCHAR(1000),
    [submittedAt] DATETIME2 NOT NULL CONSTRAINT [Submission_submittedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [score] INT,
    [feedback] NVARCHAR(max),
    [gradedAt] DATETIME2,
    CONSTRAINT [Submission_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Submission_assignmentId_studentId_key] UNIQUE NONCLUSTERED ([assignmentId],[studentId])
);

-- CreateTable
CREATE TABLE [dbo].[Puzzle] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000),
    [fen] VARCHAR(100) NOT NULL,
    [moves] VARCHAR(500) NOT NULL,
    [rating] INT NOT NULL CONSTRAINT [Puzzle_rating_df] DEFAULT 1500,
    [source] VARCHAR(50),
    [externalId] VARCHAR(50),
    [createdById] NVARCHAR(1000),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Puzzle_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Puzzle_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[PuzzleTheme] (
    [puzzleId] NVARCHAR(1000) NOT NULL,
    [theme] VARCHAR(50) NOT NULL,
    CONSTRAINT [PuzzleTheme_pkey] PRIMARY KEY CLUSTERED ([puzzleId],[theme])
);

-- CreateTable
CREATE TABLE [dbo].[PuzzleAttempt] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [puzzleId] NVARCHAR(1000) NOT NULL,
    [userId] NVARCHAR(1000) NOT NULL,
    [solved] BIT NOT NULL,
    [timeMs] INT,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [PuzzleAttempt_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [PuzzleAttempt_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[AssignmentPuzzle] (
    [assignmentId] NVARCHAR(1000) NOT NULL,
    [puzzleId] NVARCHAR(1000) NOT NULL,
    [order] INT NOT NULL,
    CONSTRAINT [AssignmentPuzzle_pkey] PRIMARY KEY CLUSTERED ([assignmentId],[puzzleId])
);

-- CreateTable
CREATE TABLE [dbo].[Tournament] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [name] NVARCHAR(200) NOT NULL,
    [format] VARCHAR(20) NOT NULL,
    [status] VARCHAR(20) NOT NULL CONSTRAINT [Tournament_status_df] DEFAULT 'DRAFT',
    [roundCount] INT NOT NULL,
    [initialSec] INT NOT NULL,
    [incrementSec] INT NOT NULL CONSTRAINT [Tournament_incrementSec_df] DEFAULT 0,
    [isOnline] BIT NOT NULL CONSTRAINT [Tournament_isOnline_df] DEFAULT 1,
    [isRated] BIT NOT NULL CONSTRAINT [Tournament_isRated_df] DEFAULT 1,
    [startsAt] DATETIME2,
    [createdById] NVARCHAR(1000) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Tournament_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Tournament_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[TournamentPlayer] (
    [tournamentId] NVARCHAR(1000) NOT NULL,
    [userId] NVARCHAR(1000) NOT NULL,
    [seed] INT,
    [score] FLOAT(53) NOT NULL CONSTRAINT [TournamentPlayer_score_df] DEFAULT 0,
    [tiebreak1] FLOAT(53) NOT NULL CONSTRAINT [TournamentPlayer_tiebreak1_df] DEFAULT 0,
    [tiebreak2] FLOAT(53) NOT NULL CONSTRAINT [TournamentPlayer_tiebreak2_df] DEFAULT 0,
    [withdrawn] BIT NOT NULL CONSTRAINT [TournamentPlayer_withdrawn_df] DEFAULT 0,
    CONSTRAINT [TournamentPlayer_pkey] PRIMARY KEY CLUSTERED ([tournamentId],[userId])
);

-- CreateTable
CREATE TABLE [dbo].[Round] (
    [id] NVARCHAR(1000) NOT NULL,
    [tournamentId] NVARCHAR(1000) NOT NULL,
    [number] INT NOT NULL,
    [status] VARCHAR(20) NOT NULL CONSTRAINT [Round_status_df] DEFAULT 'PENDING',
    CONSTRAINT [Round_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Round_tournamentId_number_key] UNIQUE NONCLUSTERED ([tournamentId],[number])
);

-- CreateTable
CREATE TABLE [dbo].[Pairing] (
    [id] NVARCHAR(1000) NOT NULL,
    [roundId] NVARCHAR(1000) NOT NULL,
    [board] INT NOT NULL,
    [whiteId] NVARCHAR(1000) NOT NULL,
    [blackId] NVARCHAR(1000),
    [result] VARCHAR(20),
    CONSTRAINT [Pairing_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Game] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [whiteId] NVARCHAR(1000) NOT NULL,
    [blackId] NVARCHAR(1000) NOT NULL,
    [pairingId] NVARCHAR(1000),
    [initialSec] INT NOT NULL,
    [incrementSec] INT NOT NULL CONSTRAINT [Game_incrementSec_df] DEFAULT 0,
    [rated] BIT NOT NULL CONSTRAINT [Game_rated_df] DEFAULT 1,
    [status] VARCHAR(20) NOT NULL CONSTRAINT [Game_status_df] DEFAULT 'WAITING',
    [result] VARCHAR(20),
    [termination] VARCHAR(30),
    [moves] NVARCHAR(max) NOT NULL CONSTRAINT [Game_moves_df] DEFAULT '',
    [fen] VARCHAR(100) NOT NULL CONSTRAINT [Game_fen_df] DEFAULT 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    [pgn] NVARCHAR(max),
    [whiteTimeMs] INT NOT NULL,
    [blackTimeMs] INT NOT NULL,
    [lastMoveAt] DATETIME2,
    [drawOfferBy] NVARCHAR(1000),
    [whiteRatingChange] INT,
    [blackRatingChange] INT,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Game_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [startedAt] DATETIME2,
    [endedAt] DATETIME2,
    CONSTRAINT [Game_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[RatingHistory] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [userId] NVARCHAR(1000) NOT NULL,
    [rating] INT NOT NULL,
    [change] INT NOT NULL,
    [gameId] NVARCHAR(1000),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [RatingHistory_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [RatingHistory_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Announcement] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [title] NVARCHAR(300) NOT NULL,
    [body] NVARCHAR(max) NOT NULL,
    [groupId] NVARCHAR(1000),
    [authorId] NVARCHAR(1000) NOT NULL,
    [pinned] BIT NOT NULL CONSTRAINT [Announcement_pinned_df] DEFAULT 0,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Announcement_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Announcement_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Material] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [title] NVARCHAR(300) NOT NULL,
    [description] NVARCHAR(max),
    [url] NVARCHAR(1000),
    [pgn] NVARCHAR(max),
    [groupId] NVARCHAR(1000),
    [createdById] NVARCHAR(1000) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Material_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [Material_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Payment] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubId] NVARCHAR(1000) NOT NULL,
    [studentId] NVARCHAR(1000) NOT NULL,
    [period] VARCHAR(7) NOT NULL,
    [amount] DECIMAL(10,2) NOT NULL,
    [paidAt] DATETIME2,
    [note] NVARCHAR(1000),
    CONSTRAINT [Payment_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [Payment_clubId_studentId_period_key] UNIQUE NONCLUSTERED ([clubId],[studentId],[period])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [User_email_idx] ON [dbo].[User]([email]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [ClubMember_clubId_role_idx] ON [dbo].[ClubMember]([clubId], [role]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Group_clubId_idx] ON [dbo].[Group]([clubId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Lesson_clubId_startsAt_idx] ON [dbo].[Lesson]([clubId], [startsAt]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Lesson_groupId_startsAt_idx] ON [dbo].[Lesson]([groupId], [startsAt]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Assignment_clubId_idx] ON [dbo].[Assignment]([clubId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Submission_clubId_idx] ON [dbo].[Submission]([clubId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Puzzle_clubId_idx] ON [dbo].[Puzzle]([clubId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Puzzle_rating_idx] ON [dbo].[Puzzle]([rating]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Puzzle_externalId_idx] ON [dbo].[Puzzle]([externalId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [PuzzleTheme_theme_idx] ON [dbo].[PuzzleTheme]([theme]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [PuzzleAttempt_clubId_userId_createdAt_idx] ON [dbo].[PuzzleAttempt]([clubId], [userId], [createdAt]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Tournament_clubId_idx] ON [dbo].[Tournament]([clubId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Game_clubId_status_idx] ON [dbo].[Game]([clubId], [status]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Game_whiteId_idx] ON [dbo].[Game]([whiteId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Game_blackId_idx] ON [dbo].[Game]([blackId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Game_pairingId_idx] ON [dbo].[Game]([pairingId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [RatingHistory_clubId_userId_createdAt_idx] ON [dbo].[RatingHistory]([clubId], [userId], [createdAt]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Announcement_clubId_createdAt_idx] ON [dbo].[Announcement]([clubId], [createdAt]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Material_clubId_idx] ON [dbo].[Material]([clubId]);

-- AddForeignKey
ALTER TABLE [dbo].[ClubMember] ADD CONSTRAINT [ClubMember_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[ClubMember] ADD CONSTRAINT [ClubMember_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[ParentLink] ADD CONSTRAINT [ParentLink_parentId_fkey] FOREIGN KEY ([parentId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[ParentLink] ADD CONSTRAINT [ParentLink_studentId_fkey] FOREIGN KEY ([studentId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Group] ADD CONSTRAINT [Group_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Group] ADD CONSTRAINT [Group_coachId_fkey] FOREIGN KEY ([coachId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[GroupMember] ADD CONSTRAINT [GroupMember_groupId_fkey] FOREIGN KEY ([groupId]) REFERENCES [dbo].[Group]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[GroupMember] ADD CONSTRAINT [GroupMember_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Lesson] ADD CONSTRAINT [Lesson_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Lesson] ADD CONSTRAINT [Lesson_groupId_fkey] FOREIGN KEY ([groupId]) REFERENCES [dbo].[Group]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Attendance] ADD CONSTRAINT [Attendance_lessonId_fkey] FOREIGN KEY ([lessonId]) REFERENCES [dbo].[Lesson]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Attendance] ADD CONSTRAINT [Attendance_studentId_fkey] FOREIGN KEY ([studentId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Assignment] ADD CONSTRAINT [Assignment_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Assignment] ADD CONSTRAINT [Assignment_groupId_fkey] FOREIGN KEY ([groupId]) REFERENCES [dbo].[Group]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Assignment] ADD CONSTRAINT [Assignment_createdById_fkey] FOREIGN KEY ([createdById]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Submission] ADD CONSTRAINT [Submission_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Submission] ADD CONSTRAINT [Submission_assignmentId_fkey] FOREIGN KEY ([assignmentId]) REFERENCES [dbo].[Assignment]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Submission] ADD CONSTRAINT [Submission_studentId_fkey] FOREIGN KEY ([studentId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Puzzle] ADD CONSTRAINT [Puzzle_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Puzzle] ADD CONSTRAINT [Puzzle_createdById_fkey] FOREIGN KEY ([createdById]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[PuzzleTheme] ADD CONSTRAINT [PuzzleTheme_puzzleId_fkey] FOREIGN KEY ([puzzleId]) REFERENCES [dbo].[Puzzle]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[PuzzleAttempt] ADD CONSTRAINT [PuzzleAttempt_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[PuzzleAttempt] ADD CONSTRAINT [PuzzleAttempt_puzzleId_fkey] FOREIGN KEY ([puzzleId]) REFERENCES [dbo].[Puzzle]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[PuzzleAttempt] ADD CONSTRAINT [PuzzleAttempt_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[AssignmentPuzzle] ADD CONSTRAINT [AssignmentPuzzle_assignmentId_fkey] FOREIGN KEY ([assignmentId]) REFERENCES [dbo].[Assignment]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[AssignmentPuzzle] ADD CONSTRAINT [AssignmentPuzzle_puzzleId_fkey] FOREIGN KEY ([puzzleId]) REFERENCES [dbo].[Puzzle]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Tournament] ADD CONSTRAINT [Tournament_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Tournament] ADD CONSTRAINT [Tournament_createdById_fkey] FOREIGN KEY ([createdById]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[TournamentPlayer] ADD CONSTRAINT [TournamentPlayer_tournamentId_fkey] FOREIGN KEY ([tournamentId]) REFERENCES [dbo].[Tournament]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[TournamentPlayer] ADD CONSTRAINT [TournamentPlayer_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Round] ADD CONSTRAINT [Round_tournamentId_fkey] FOREIGN KEY ([tournamentId]) REFERENCES [dbo].[Tournament]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Pairing] ADD CONSTRAINT [Pairing_roundId_fkey] FOREIGN KEY ([roundId]) REFERENCES [dbo].[Round]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Pairing] ADD CONSTRAINT [Pairing_whiteId_fkey] FOREIGN KEY ([whiteId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Pairing] ADD CONSTRAINT [Pairing_blackId_fkey] FOREIGN KEY ([blackId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Game] ADD CONSTRAINT [Game_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Game] ADD CONSTRAINT [Game_whiteId_fkey] FOREIGN KEY ([whiteId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Game] ADD CONSTRAINT [Game_blackId_fkey] FOREIGN KEY ([blackId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Game] ADD CONSTRAINT [Game_pairingId_fkey] FOREIGN KEY ([pairingId]) REFERENCES [dbo].[Pairing]([id]) ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[RatingHistory] ADD CONSTRAINT [RatingHistory_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[RatingHistory] ADD CONSTRAINT [RatingHistory_userId_fkey] FOREIGN KEY ([userId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[RatingHistory] ADD CONSTRAINT [RatingHistory_gameId_fkey] FOREIGN KEY ([gameId]) REFERENCES [dbo].[Game]([id]) ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Announcement] ADD CONSTRAINT [Announcement_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Announcement] ADD CONSTRAINT [Announcement_groupId_fkey] FOREIGN KEY ([groupId]) REFERENCES [dbo].[Group]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Announcement] ADD CONSTRAINT [Announcement_authorId_fkey] FOREIGN KEY ([authorId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Material] ADD CONSTRAINT [Material_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Material] ADD CONSTRAINT [Material_groupId_fkey] FOREIGN KEY ([groupId]) REFERENCES [dbo].[Group]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Material] ADD CONSTRAINT [Material_createdById_fkey] FOREIGN KEY ([createdById]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Payment] ADD CONSTRAINT [Payment_clubId_fkey] FOREIGN KEY ([clubId]) REFERENCES [dbo].[Club]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[Payment] ADD CONSTRAINT [Payment_studentId_fkey] FOREIGN KEY ([studentId]) REFERENCES [dbo].[User]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
