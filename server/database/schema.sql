/* ============================================================================
   SkillSwap - Student-to-Student Peer Tutoring Platform
   Microsoft SQL Server Database Schema (T-SQL)
   Target RDBMS: Microsoft SQL Server 2019 / 2022 (Developer or Express Edition)
   ============================================================================ */

IF DB_ID(N'SkillSwapDB') IS NULL
BEGIN
    CREATE DATABASE SkillSwapDB;
END
GO

USE SkillSwapDB;
GO

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

/* Drop objects in reverse dependency order when re-initializing a clean schema */
IF OBJECT_ID(N'dbo.TR_Reviews_ValidateCompletedBooking', N'TR') IS NOT NULL
    DROP TRIGGER dbo.TR_Reviews_ValidateCompletedBooking;
GO

IF OBJECT_ID(N'dbo.Notifications', N'U') IS NOT NULL DROP TABLE dbo.Notifications;
IF OBJECT_ID(N'dbo.Reviews', N'U') IS NOT NULL DROP TABLE dbo.Reviews;
IF OBJECT_ID(N'dbo.Bookings', N'U') IS NOT NULL DROP TABLE dbo.Bookings;
IF OBJECT_ID(N'dbo.Availability', N'U') IS NOT NULL DROP TABLE dbo.Availability;
IF OBJECT_ID(N'dbo.TutorOfferings', N'U') IS NOT NULL DROP TABLE dbo.TutorOfferings;
IF OBJECT_ID(N'dbo.Subjects', N'U') IS NOT NULL DROP TABLE dbo.Subjects;
IF OBJECT_ID(N'dbo.Users', N'U') IS NOT NULL DROP TABLE dbo.Users;
GO

/* ============================================================================
   1. Users
   Stores both students (who can act as learners and/or tutors) and admins.
   ============================================================================ */
CREATE TABLE dbo.Users (
    UserID              INT IDENTITY(1,1) NOT NULL,
    FullName            NVARCHAR(150)     NOT NULL,
    Email               NVARCHAR(255)     NOT NULL,
    RegistrationNumber  NVARCHAR(50)      NOT NULL,
    PasswordHash        NVARCHAR(255)     NOT NULL,
    Role                NVARCHAR(20)      NOT NULL CONSTRAINT DF_Users_Role DEFAULT N'Student',
    Bio                 NVARCHAR(MAX)     NULL,
    Department          NVARCHAR(150)     NULL,
    ProfileImage        NVARCHAR(500)     NULL,
    AccountStatus       NVARCHAR(20)      NOT NULL CONSTRAINT DF_Users_AccountStatus DEFAULT N'Active',
    CreatedAt           DATETIME2(0)      NOT NULL CONSTRAINT DF_Users_CreatedAt DEFAULT SYSUTCDATETIME(),
    UpdatedAt           DATETIME2(0)      NOT NULL CONSTRAINT DF_Users_UpdatedAt DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_Users PRIMARY KEY CLUSTERED (UserID),
    CONSTRAINT UQ_Users_Email UNIQUE (Email),
    CONSTRAINT UQ_Users_RegistrationNumber UNIQUE (RegistrationNumber),
    CONSTRAINT CK_Users_Role CHECK (Role IN (N'Student', N'Admin')),
    CONSTRAINT CK_Users_AccountStatus CHECK (AccountStatus IN (N'Active', N'Inactive')),
    CONSTRAINT CK_Users_FullName_NotEmpty CHECK (LEN(LTRIM(RTRIM(FullName))) >= 2)
);
GO

/* ============================================================================
   2. Subjects
   Academic subjects managed by administrators and offered by student tutors.
   ============================================================================ */
CREATE TABLE dbo.Subjects (
    SubjectID    INT IDENTITY(1,1) NOT NULL,
    SubjectName  NVARCHAR(150)     NOT NULL,
    Description  NVARCHAR(MAX)     NULL,
    CreatedAt    DATETIME2(0)      NOT NULL CONSTRAINT DF_Subjects_CreatedAt DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_Subjects PRIMARY KEY CLUSTERED (SubjectID),
    CONSTRAINT UQ_Subjects_SubjectName UNIQUE (SubjectName),
    CONSTRAINT CK_Subjects_Name_NotEmpty CHECK (LEN(LTRIM(RTRIM(SubjectName))) >= 2)
);
GO

/* ============================================================================
   3. TutorOfferings
   Maps tutors (Users) to subjects they are qualified to teach.
   Prevents duplicate subject offerings per tutor via UQ_TutorOfferings_Tutor_Subject.
   ============================================================================ */
CREATE TABLE dbo.TutorOfferings (
    OfferingID           INT IDENTITY(1,1) NOT NULL,
    TutorID              INT               NOT NULL,
    SubjectID            INT               NOT NULL,
    Qualifications       NVARCHAR(255)     NULL,
    Experience           NVARCHAR(255)     NULL,
    Description          NVARCHAR(MAX)     NULL,
    TeachingPreferences  NVARCHAR(255)     NULL,
    CreatedAt            DATETIME2(0)      NOT NULL CONSTRAINT DF_TutorOfferings_CreatedAt DEFAULT SYSUTCDATETIME(),
    UpdatedAt            DATETIME2(0)      NOT NULL CONSTRAINT DF_TutorOfferings_UpdatedAt DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_TutorOfferings PRIMARY KEY CLUSTERED (OfferingID),
    CONSTRAINT FK_TutorOfferings_Tutor FOREIGN KEY (TutorID)
        REFERENCES dbo.Users(UserID) ON DELETE NO ACTION,
    CONSTRAINT FK_TutorOfferings_Subject FOREIGN KEY (SubjectID)
        REFERENCES dbo.Subjects(SubjectID) ON DELETE NO ACTION,
    CONSTRAINT UQ_TutorOfferings_Tutor_Subject UNIQUE (TutorID, SubjectID)
);
GO

/* ============================================================================
   4. Availability
   Weekly recurring time slots when a tutor is available to teach.
   DayOfWeek follows standard 0-6 numbering: 0 = Sunday ... 6 = Saturday.
   ============================================================================ */
CREATE TABLE dbo.Availability (
    AvailabilityID  INT IDENTITY(1,1) NOT NULL,
    TutorID         INT               NOT NULL,
    DayOfWeek       TINYINT           NOT NULL,
    StartTime       TIME(0)           NOT NULL,
    EndTime         TIME(0)           NOT NULL,
    CreatedAt       DATETIME2(0)      NOT NULL CONSTRAINT DF_Availability_CreatedAt DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_Availability PRIMARY KEY CLUSTERED (AvailabilityID),
    CONSTRAINT FK_Availability_Tutor FOREIGN KEY (TutorID)
        REFERENCES dbo.Users(UserID) ON DELETE NO ACTION,
    CONSTRAINT CK_Availability_DayOfWeek CHECK (DayOfWeek BETWEEN 0 AND 6),
    CONSTRAINT CK_Availability_TimeRange CHECK (StartTime < EndTime)
);
GO

/* ============================================================================
   5. Bookings
   Tutoring session requests and lifecycle records.
   Uses NO ACTION foreign keys to preserve full academic booking history.
   ============================================================================ */
CREATE TABLE dbo.Bookings (
    BookingID    INT IDENTITY(1,1) NOT NULL,
    LearnerID    INT               NOT NULL,
    TutorID      INT               NOT NULL,
    SubjectID    INT               NOT NULL,
    BookingDate  DATE              NOT NULL,
    StartTime    TIME(0)           NOT NULL,
    EndTime      TIME(0)           NOT NULL,
    Message      NVARCHAR(MAX)     NULL,
    Status       NVARCHAR(20)      NOT NULL CONSTRAINT DF_Bookings_Status DEFAULT N'Pending',
    CreatedAt    DATETIME2(0)      NOT NULL CONSTRAINT DF_Bookings_CreatedAt DEFAULT SYSUTCDATETIME(),
    UpdatedAt    DATETIME2(0)      NOT NULL CONSTRAINT DF_Bookings_UpdatedAt DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_Bookings PRIMARY KEY CLUSTERED (BookingID),
    CONSTRAINT FK_Bookings_Learner FOREIGN KEY (LearnerID)
        REFERENCES dbo.Users(UserID) ON DELETE NO ACTION,
    CONSTRAINT FK_Bookings_Tutor FOREIGN KEY (TutorID)
        REFERENCES dbo.Users(UserID) ON DELETE NO ACTION,
    CONSTRAINT FK_Bookings_Subject FOREIGN KEY (SubjectID)
        REFERENCES dbo.Subjects(SubjectID) ON DELETE NO ACTION,
    CONSTRAINT CK_Bookings_NoSelfBooking CHECK (LearnerID <> TutorID),
    CONSTRAINT CK_Bookings_TimeRange CHECK (StartTime < EndTime),
    CONSTRAINT CK_Bookings_Status CHECK (Status IN (N'Pending', N'Accepted', N'Rejected', N'Cancelled', N'Completed'))
);
GO

/* ============================================================================
   6. Reviews
   One review per completed booking, written by the learner for the tutor.
   ============================================================================ */
CREATE TABLE dbo.Reviews (
    ReviewID   INT IDENTITY(1,1) NOT NULL,
    BookingID  INT               NOT NULL,
    LearnerID  INT               NOT NULL,
    TutorID    INT               NOT NULL,
    Rating     INT               NOT NULL,
    Comment    NVARCHAR(MAX)     NULL,
    CreatedAt  DATETIME2(0)      NOT NULL CONSTRAINT DF_Reviews_CreatedAt DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_Reviews PRIMARY KEY CLUSTERED (ReviewID),
    CONSTRAINT UQ_Reviews_BookingID UNIQUE (BookingID),
    CONSTRAINT FK_Reviews_Booking FOREIGN KEY (BookingID)
        REFERENCES dbo.Bookings(BookingID) ON DELETE NO ACTION,
    CONSTRAINT FK_Reviews_Learner FOREIGN KEY (LearnerID)
        REFERENCES dbo.Users(UserID) ON DELETE NO ACTION,
    CONSTRAINT FK_Reviews_Tutor FOREIGN KEY (TutorID)
        REFERENCES dbo.Users(UserID) ON DELETE NO ACTION,
    CONSTRAINT CK_Reviews_Rating CHECK (Rating BETWEEN 1 AND 5),
    CONSTRAINT CK_Reviews_NoSelfReview CHECK (LearnerID <> TutorID)
);
GO

/* ============================================================================
   7. Notifications
   In-app notifications triggered by booking and review events.
   ============================================================================ */
CREATE TABLE dbo.Notifications (
    NotificationID  INT IDENTITY(1,1) NOT NULL,
    UserID          INT               NOT NULL,
    Title           NVARCHAR(200)     NOT NULL,
    Message         NVARCHAR(MAX)     NOT NULL,
    IsRead          BIT               NOT NULL CONSTRAINT DF_Notifications_IsRead DEFAULT 0,
    CreatedAt       DATETIME2(0)      NOT NULL CONSTRAINT DF_Notifications_CreatedAt DEFAULT SYSUTCDATETIME(),

    CONSTRAINT PK_Notifications PRIMARY KEY CLUSTERED (NotificationID),
    CONSTRAINT FK_Notifications_User FOREIGN KEY (UserID)
        REFERENCES dbo.Users(UserID) ON DELETE NO ACTION
);
GO

/* ============================================================================
   Database Integrity Trigger for Reviews
   Ensures reviews strictly belong to the learner and tutor of a Completed booking.
   ============================================================================ */
CREATE TRIGGER dbo.TR_Reviews_ValidateCompletedBooking
ON dbo.Reviews
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1
        FROM inserted i
        LEFT JOIN dbo.Bookings b ON i.BookingID = b.BookingID
        WHERE b.BookingID IS NULL
           OR b.Status <> N'Completed'
           OR b.LearnerID <> i.LearnerID
           OR b.TutorID <> i.TutorID
    )
    BEGIN
        RAISERROR(N'Reviews can only be submitted by the booking learner for the assigned tutor on a Completed booking.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END
END;
GO

/* ============================================================================
   Performance Indexes
   ============================================================================ */
CREATE NONCLUSTERED INDEX IX_Users_Email
    ON dbo.Users (Email)
    INCLUDE (UserID, FullName, Role, AccountStatus);

CREATE NONCLUSTERED INDEX IX_Users_RegistrationNumber
    ON dbo.Users (RegistrationNumber)
    INCLUDE (UserID, FullName);

CREATE NONCLUSTERED INDEX IX_Users_Role_Status
    ON dbo.Users (Role, AccountStatus)
    INCLUDE (FullName, Department);

CREATE NONCLUSTERED INDEX IX_TutorOfferings_TutorID
    ON dbo.TutorOfferings (TutorID)
    INCLUDE (SubjectID, Qualifications, Experience);

CREATE NONCLUSTERED INDEX IX_TutorOfferings_SubjectID
    ON dbo.TutorOfferings (SubjectID)
    INCLUDE (TutorID);

CREATE NONCLUSTERED INDEX IX_Availability_TutorID_DayOfWeek
    ON dbo.Availability (TutorID, DayOfWeek)
    INCLUDE (StartTime, EndTime);

CREATE NONCLUSTERED INDEX IX_Bookings_TutorID_Date_Status
    ON dbo.Bookings (TutorID, BookingDate, Status)
    INCLUDE (LearnerID, SubjectID, StartTime, EndTime);

CREATE NONCLUSTERED INDEX IX_Bookings_LearnerID_Date_Status
    ON dbo.Bookings (LearnerID, BookingDate, Status)
    INCLUDE (TutorID, SubjectID, StartTime, EndTime);

CREATE NONCLUSTERED INDEX IX_Bookings_SubjectID
    ON dbo.Bookings (SubjectID);

CREATE NONCLUSTERED INDEX IX_Bookings_BookingDate
    ON dbo.Bookings (BookingDate);

CREATE NONCLUSTERED INDEX IX_Bookings_Status
    ON dbo.Bookings (Status);

CREATE NONCLUSTERED INDEX IX_Reviews_TutorID
    ON dbo.Reviews (TutorID)
    INCLUDE (Rating, CreatedAt);

CREATE NONCLUSTERED INDEX IX_Reviews_LearnerID
    ON dbo.Reviews (LearnerID);

CREATE NONCLUSTERED INDEX IX_Notifications_UserID_IsRead
    ON dbo.Notifications (UserID, IsRead, CreatedAt DESC);
GO
