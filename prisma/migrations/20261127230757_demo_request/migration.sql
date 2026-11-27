BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[LearnWorld] DROP CONSTRAINT [LearnWorld_icon_df];
ALTER TABLE [dbo].[LearnWorld] ADD CONSTRAINT [LearnWorld_icon_df] DEFAULT '♟' FOR [icon];

-- CreateTable
CREATE TABLE [dbo].[DemoRequest] (
    [id] NVARCHAR(1000) NOT NULL,
    [clubName] NVARCHAR(200) NOT NULL,
    [contactName] NVARCHAR(200) NOT NULL,
    [phone] VARCHAR(30),
    [email] NVARCHAR(255),
    [city] NVARCHAR(100),
    [studentCount] INT,
    [message] NVARCHAR(2000),
    [kvkkConsent] BIT NOT NULL CONSTRAINT [DemoRequest_kvkkConsent_df] DEFAULT 0,
    [status] VARCHAR(20) NOT NULL CONSTRAINT [DemoRequest_status_df] DEFAULT 'NEW',
    [note] NVARCHAR(2000),
    [ip] VARCHAR(64),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [DemoRequest_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [DemoRequest_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [DemoRequest_status_createdAt_idx] ON [dbo].[DemoRequest]([status], [createdAt]);

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
