/* ============================================================================
   SkillSwap - Stored Procedures (T-SQL)
   All multi-write and concurrency-sensitive workflows use explicit
   transactions, SET XACT_ABORT ON, TRY...CATCH, and locking hints.
   ============================================================================ */

USE SkillSwapDB;
GO

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

/* ============================================================================
   1. sp_RegisterStudent
   Registers a new student account, enforces unique Email & RegistrationNumber,
   and creates an initial welcome notification inside a single transaction.
   ============================================================================ */
CREATE OR ALTER PROCEDURE dbo.sp_RegisterStudent
    @FullName           NVARCHAR(150),
    @Email              NVARCHAR(255),
    @RegistrationNumber NVARCHAR(50),
    @PasswordHash       NVARCHAR(255),
    @Department         NVARCHAR(150) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @NormalizedEmail NVARCHAR(255) = LOWER(LTRIM(RTRIM(@Email)));
    DECLARE @NormalizedReg   NVARCHAR(50)  = UPPER(LTRIM(RTRIM(@RegistrationNumber)));
    DECLARE @TrimmedName     NVARCHAR(150) = LTRIM(RTRIM(@FullName));
    DECLARE @NewUserID       INT;

    IF LEN(@TrimmedName) < 2
        THROW 50001, N'Full name must be at least 2 characters long.', 1;

    IF LEN(@NormalizedEmail) < 5 OR CHARINDEX(N'@', @NormalizedEmail) = 0
        THROW 50002, N'Please provide a valid university email address.', 1;

    IF LEN(@NormalizedReg) < 2
        THROW 50003, N'Student registration number is required.', 1;

    BEGIN TRY
        BEGIN TRANSACTION;

        IF EXISTS (SELECT 1 FROM dbo.Users WITH (UPDLOCK, HOLDLOCK) WHERE LOWER(Email) = @NormalizedEmail)
            THROW 50004, N'An account with this email address already exists.', 1;

        IF EXISTS (SELECT 1 FROM dbo.Users WITH (UPDLOCK, HOLDLOCK) WHERE UPPER(RegistrationNumber) = @NormalizedReg)
            THROW 50005, N'An account with this student registration number already exists.', 1;

        INSERT INTO dbo.Users (
            FullName,
            Email,
            RegistrationNumber,
            PasswordHash,
            Role,
            Department,
            AccountStatus
        )
        VALUES (
            @TrimmedName,
            @NormalizedEmail,
            @NormalizedReg,
            @PasswordHash,
            N'Student',
            NULLIF(LTRIM(RTRIM(@Department)), N''),
            N'Active'
        );

        SET @NewUserID = SCOPE_IDENTITY();

        INSERT INTO dbo.Notifications (UserID, Title, Message)
        VALUES (
            @NewUserID,
            N'Welcome to SkillSwap!',
            N'Your student account is ready. You can search for peer tutors or list subjects you can teach anytime.'
        );

        COMMIT TRANSACTION;

        SELECT
            UserID,
            FullName,
            Email,
            RegistrationNumber,
            Role,
            Bio,
            Department,
            ProfileImage,
            AccountStatus,
            CreatedAt
        FROM dbo.Users
        WHERE UserID = @NewUserID;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END;
GO

/* ============================================================================
   2. sp_GetAvailableTutors
   Searches, filters, sorts, and paginates active student tutors.
   Returns 3 result sets: paged tutors (+ TotalCount), offerings, availability.
   ============================================================================ */
CREATE OR ALTER PROCEDURE dbo.sp_GetAvailableTutors
    @Search     NVARCHAR(150) = NULL,
    @SubjectId  INT           = NULL,
    @DayOfWeek  TINYINT       = NULL,
    @MinRating  DECIMAL(3,2)  = NULL,
    @SortBy     NVARCHAR(30)  = N'highest_rated',
    @Page       INT           = 1,
    @PageSize   INT           = 9
AS
BEGIN
    SET NOCOUNT ON;

    IF @Page IS NULL OR @Page < 1 SET @Page = 1;
    IF @PageSize IS NULL OR @PageSize < 1 SET @PageSize = 9;
    IF @PageSize > 50 SET @PageSize = 50;

    DECLARE @Offset INT = (@Page - 1) * @PageSize;
    DECLARE @SearchPattern NVARCHAR(160) = NULL;

    IF @Search IS NOT NULL AND LEN(LTRIM(RTRIM(@Search))) > 0
        SET @SearchPattern = N'%' + LTRIM(RTRIM(@Search)) + N'%';

    ;WITH TutorBase AS (
        SELECT
            u.UserID AS TutorID,
            u.FullName,
            u.Department,
            u.Bio,
            u.ProfileImage,
            u.CreatedAt AS MemberSince,
            ISNULL(vr.AverageRating, 0.00) AS AverageRating,
            ISNULL(vr.ReviewCount, 0) AS ReviewCount,
            COUNT(DISTINCT o.OfferingID) AS SubjectCount,
            MAX(o.CreatedAt) AS LatestOfferingAt,
            (SELECT COUNT(DISTINCT a2.AvailabilityID)
               FROM dbo.Availability a2
              WHERE a2.TutorID = u.UserID) AS AvailabilityCount
        FROM dbo.Users u
        INNER JOIN dbo.TutorOfferings o ON u.UserID = o.TutorID
        INNER JOIN dbo.Subjects s ON o.SubjectID = s.SubjectID
        LEFT JOIN dbo.vw_TutorRatings vr ON u.UserID = vr.TutorID
        WHERE u.Role = N'Student'
          AND u.AccountStatus = N'Active'
          AND (
              @SubjectId IS NULL
              OR EXISTS (
                  SELECT 1
                  FROM dbo.TutorOfferings o2
                  WHERE o2.TutorID = u.UserID AND o2.SubjectID = @SubjectId
              )
          )
          AND (
              @DayOfWeek IS NULL
              OR EXISTS (
                  SELECT 1
                  FROM dbo.Availability a
                  WHERE a.TutorID = u.UserID AND a.DayOfWeek = @DayOfWeek
              )
          )
          AND (
              @MinRating IS NULL
              OR ISNULL(vr.AverageRating, 0.00) >= @MinRating
          )
          AND (
              @SearchPattern IS NULL
              OR u.FullName LIKE @SearchPattern
              OR ISNULL(u.Department, N'') LIKE @SearchPattern
              OR ISNULL(u.Bio, N'') LIKE @SearchPattern
              OR EXISTS (
                  SELECT 1
                  FROM dbo.TutorOfferings o3
                  INNER JOIN dbo.Subjects s3 ON o3.SubjectID = s3.SubjectID
                  WHERE o3.TutorID = u.UserID
                    AND (
                        s3.SubjectName LIKE @SearchPattern
                        OR ISNULL(o3.Qualifications, N'') LIKE @SearchPattern
                        OR ISNULL(o3.Experience, N'') LIKE @SearchPattern
                        OR ISNULL(o3.Description, N'') LIKE @SearchPattern
                    )
              )
          )
        GROUP BY
            u.UserID,
            u.FullName,
            u.Department,
            u.Bio,
            u.ProfileImage,
            u.CreatedAt,
            vr.AverageRating,
            vr.ReviewCount
    ),
    OrderedTutors AS (
        SELECT
            *,
            COUNT(*) OVER() AS TotalCount,
            ROW_NUMBER() OVER (
                ORDER BY
                    CASE WHEN @SortBy = N'smart_match' THEN (CASE WHEN AvailabilityCount > 0 THEN 2.0 ELSE 0 END) + (AverageRating * ReviewCount + 3.5 * 5.0) / (ReviewCount + 5.0) END DESC,
                    CASE WHEN @SortBy = N'highest_rated' THEN AverageRating END DESC,
                    CASE WHEN @SortBy = N'highest_rated' THEN ReviewCount END DESC,
                    CASE WHEN @SortBy = N'most_reviewed' THEN ReviewCount END DESC,
                    CASE WHEN @SortBy = N'most_reviewed' THEN AverageRating END DESC,
                    CASE WHEN @SortBy = N'recently_added' THEN LatestOfferingAt END DESC,
                    AverageRating DESC,
                    FullName ASC, TutorID ASC
            ) AS RowNum
        FROM TutorBase
    )
    SELECT
        TutorID,
        FullName,
        Department,
        Bio,
        ProfileImage,
        MemberSince,
        AverageRating,
        ReviewCount,
        SubjectCount,
        AvailabilityCount,
        LatestOfferingAt,
        TotalCount, RowNum
    INTO #PagedTutors
    FROM OrderedTutors
    ORDER BY RowNum
    OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY;

    /* Result Set 1: Paged Tutors */
    SELECT * FROM #PagedTutors ORDER BY RowNum;

    /* Result Set 2: Offerings for those tutors */
    SELECT
        o.OfferingID,
        o.TutorID,
        o.SubjectID,
        s.SubjectName,
        o.Qualifications,
        o.Experience,
        o.Description,
        o.TeachingPreferences,
        o.CreatedAt
    FROM dbo.TutorOfferings o
    INNER JOIN dbo.Subjects s ON o.SubjectID = s.SubjectID
    WHERE o.TutorID IN (SELECT TutorID FROM #PagedTutors)
    ORDER BY s.SubjectName ASC;

    /* Result Set 3: Weekly availability slots for those tutors */
    SELECT
        a.AvailabilityID,
        a.TutorID,
        a.DayOfWeek,
        CONVERT(VARCHAR(5), a.StartTime, 108) AS StartTime,
        CONVERT(VARCHAR(5), a.EndTime, 108)   AS EndTime
    FROM dbo.Availability a
    WHERE a.TutorID IN (SELECT TutorID FROM #PagedTutors)
    ORDER BY a.DayOfWeek ASC, a.StartTime ASC;

    DROP TABLE #PagedTutors;
END;
GO

/* ============================================================================
   3. sp_CreateBooking
   Creates a new Pending booking with strict transactional concurrency checks:
   - Prevents self-booking
   - Validates active learner & tutor accounts
   - Validates date/time is not in the past
   - Validates tutor teaches the requested subject
   - Validates requested slot falls within tutor's weekly availability
   - Prevents overlapping Accepted bookings for tutor
   - Prevents overlapping Pending/Accepted bookings for learner
   - Notifies the tutor in the same transaction
   ============================================================================ */
CREATE OR ALTER PROCEDURE dbo.sp_CreateBooking
    @LearnerID    INT,
    @TutorID      INT,
    @SubjectID    INT,
    @BookingDate  DATE,
    @StartTimeStr VARCHAR(8),
    @EndTimeStr   VARCHAR(8),
    @Message      NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @StartTime TIME(0) = TRY_CAST(@StartTimeStr AS TIME(0));
    DECLARE @EndTime   TIME(0) = TRY_CAST(@EndTimeStr AS TIME(0));
    DECLARE @Today     DATE    = CAST(DATEADD(minute, 300, SYSUTCDATETIME()) AS DATE);
    DECLARE @NowTime   TIME(0) = CAST(DATEADD(minute, 300, SYSUTCDATETIME()) AS TIME(0));
    DECLARE @DayOfWeek TINYINT;
    DECLARE @NewBookingID INT;
    DECLARE @LearnerName NVARCHAR(150);
    DECLARE @SubjectName NVARCHAR(150);

    IF @LearnerID = @TutorID
        THROW 50010, N'You cannot book a tutoring session with yourself.', 1;

    IF @StartTime IS NULL OR @EndTime IS NULL OR @StartTime >= @EndTime
        THROW 50011, N'Booking start time must be earlier than end time.', 1;

    IF @BookingDate < @Today
        THROW 50012, N'Booking date cannot be in the past.', 1;

    IF @BookingDate = @Today AND @StartTime <= @NowTime
        THROW 50013, N'Booking start time for today must be in the future.', 1;

    /* Locale-independent weekday: 0 = Sunday, 1 = Monday ... 6 = Saturday */
    SET @DayOfWeek = (DATEPART(WEEKDAY, @BookingDate) + @@DATEFIRST - 1) % 7;

    BEGIN TRY
        BEGIN TRANSACTION;

        SELECT @LearnerName = FullName
        FROM dbo.Users
        WHERE UserID = @LearnerID AND AccountStatus = N'Active';

        IF @LearnerName IS NULL
            THROW 50014, N'Learner account is invalid or inactive.', 1;

        IF NOT EXISTS (
            SELECT 1 FROM dbo.Users
            WHERE UserID = @TutorID AND Role = N'Student' AND AccountStatus = N'Active'
        )
            THROW 50015, N'Selected tutor account is unavailable.', 1;

        SELECT @SubjectName = s.SubjectName
        FROM dbo.TutorOfferings o
        INNER JOIN dbo.Subjects s ON o.SubjectID = s.SubjectID
        WHERE o.TutorID = @TutorID AND o.SubjectID = @SubjectID;

        IF @SubjectName IS NULL
            THROW 50016, N'This tutor does not currently offer the selected subject.', 1;

        IF NOT EXISTS (
            SELECT 1
            FROM dbo.Availability WITH (HOLDLOCK)
            WHERE TutorID = @TutorID
              AND DayOfWeek = @DayOfWeek
              AND StartTime <= @StartTime
              AND EndTime >= @EndTime
        )
            THROW 50017, N'Requested time slot does not fall within the tutor''s listed availability for that day.', 1;

        /* Lock relevant booking rows for tutor and learner on that date to prevent race conditions */
        IF EXISTS (
            SELECT 1
            FROM dbo.Bookings WITH (UPDLOCK, HOLDLOCK)
            WHERE (TutorID = @TutorID OR LearnerID = @TutorID)
              AND BookingDate = @BookingDate
              AND Status = N'Accepted'
              AND StartTime < @EndTime
              AND EndTime > @StartTime
        )
            THROW 50018, N'The tutor already has an accepted session overlapping this time slot.', 1;

        IF EXISTS (
            SELECT 1
            FROM dbo.Bookings WITH (UPDLOCK, HOLDLOCK)
            WHERE (LearnerID = @LearnerID OR TutorID = @LearnerID)
              AND BookingDate = @BookingDate
              AND Status IN (N'Pending', N'Accepted')
              AND StartTime < @EndTime
              AND EndTime > @StartTime
        )
            THROW 50019, N'You already have a pending or accepted booking overlapping this time slot.', 1;

        INSERT INTO dbo.Bookings (
            LearnerID,
            TutorID,
            SubjectID,
            BookingDate,
            StartTime,
            EndTime,
            Message,
            Status
        )
        VALUES (
            @LearnerID,
            @TutorID,
            @SubjectID,
            @BookingDate,
            @StartTime,
            @EndTime,
            NULLIF(LTRIM(RTRIM(@Message)), N''),
            N'Pending'
        );

        SET @NewBookingID = SCOPE_IDENTITY();

        INSERT INTO dbo.Notifications (UserID, Title, Message)
        VALUES (
            @TutorID,
            N'New Tutoring Request',
            @LearnerName + N' requested a ' + @SubjectName + N' session on '
            + CONVERT(NVARCHAR(10), @BookingDate, 120) + N' ('
            + CONVERT(NVARCHAR(5), @StartTime, 108) + N' - '
            + CONVERT(NVARCHAR(5), @EndTime, 108) + N').'
        );

        COMMIT TRANSACTION;

        SELECT * FROM dbo.vw_BookingDetails WHERE BookingID = @NewBookingID;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END;
GO

/* ============================================================================
   4. sp_AcceptBooking
   Accepts a Pending booking atomically after re-checking availability and
   ensuring no overlapping Accepted bookings exist for either participant.
   ============================================================================ */
CREATE OR ALTER PROCEDURE dbo.sp_AcceptBooking
    @BookingID INT,
    @TutorID   INT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @CurrentStatus NVARCHAR(20);
    DECLARE @OwnerTutorID  INT;
    DECLARE @LearnerID     INT;
    DECLARE @SubjectID     INT;
    DECLARE @BookingDate   DATE;
    DECLARE @StartTime     TIME(0);
    DECLARE @EndTime       TIME(0);
    DECLARE @DayOfWeek     TINYINT;
    DECLARE @TutorName     NVARCHAR(150);
    DECLARE @SubjectName   NVARCHAR(150);

    BEGIN TRY
        BEGIN TRANSACTION;

        SELECT
            @OwnerTutorID  = b.TutorID,
            @LearnerID     = b.LearnerID,
            @SubjectID     = b.SubjectID,
            @BookingDate   = b.BookingDate,
            @StartTime     = b.StartTime,
            @EndTime       = b.EndTime,
            @CurrentStatus = b.Status,
            @TutorName     = t.FullName,
            @SubjectName   = s.SubjectName
        FROM dbo.Bookings b WITH (UPDLOCK, HOLDLOCK)
        INNER JOIN dbo.Users t ON b.TutorID = t.UserID
        INNER JOIN dbo.Subjects s ON b.SubjectID = s.SubjectID
        WHERE b.BookingID = @BookingID;

        IF @OwnerTutorID IS NULL
            THROW 50020, N'Booking not found.', 1;

        IF @OwnerTutorID <> @TutorID
            THROW 50021, N'You are not authorized to accept this booking.', 1;

        IF @CurrentStatus <> N'Pending'
            THROW 50022, N'Only pending booking requests can be accepted.', 1;

        IF @BookingDate < CAST(DATEADD(minute, 300, SYSUTCDATETIME()) AS DATE) OR (@BookingDate = CAST(DATEADD(minute, 300, SYSUTCDATETIME()) AS DATE) AND @StartTime <= CAST(DATEADD(minute, 300, SYSUTCDATETIME()) AS TIME(0)))
            THROW 50023, N'Cannot accept a booking whose date has already passed.', 1;

        IF NOT EXISTS (
            SELECT 1 FROM dbo.TutorOfferings
            WHERE TutorID = @TutorID AND SubjectID = @SubjectID
        )
            THROW 50024, N'You no longer offer this subject.', 1;

        SET @DayOfWeek = (DATEPART(WEEKDAY, @BookingDate) + @@DATEFIRST - 1) % 7;

        IF NOT EXISTS (
            SELECT 1
            FROM dbo.Availability WITH (HOLDLOCK)
            WHERE TutorID = @TutorID
              AND DayOfWeek = @DayOfWeek
              AND StartTime <= @StartTime
              AND EndTime >= @EndTime
        )
            THROW 50025, N'This booking no longer fits within your configured availability.', 1;

        IF EXISTS (
            SELECT 1
            FROM dbo.Bookings WITH (UPDLOCK, HOLDLOCK)
            WHERE (TutorID = @TutorID OR LearnerID = @TutorID)
              AND BookingID <> @BookingID
              AND BookingDate = @BookingDate
              AND Status = N'Accepted'
              AND StartTime < @EndTime
              AND EndTime > @StartTime
        )
            THROW 50026, N'You already have another accepted session overlapping this date and time.', 1;

        IF EXISTS (
            SELECT 1
            FROM dbo.Bookings WITH (UPDLOCK, HOLDLOCK)
            WHERE (LearnerID = @LearnerID OR TutorID = @LearnerID)
              AND BookingID <> @BookingID
              AND BookingDate = @BookingDate
              AND Status = N'Accepted'
              AND StartTime < @EndTime
              AND EndTime > @StartTime
        )
            THROW 50027, N'The learner now has another accepted session overlapping this time slot.', 1;

        UPDATE dbo.Bookings
        SET Status = N'Accepted',
            UpdatedAt = SYSUTCDATETIME()
        WHERE BookingID = @BookingID;

        INSERT INTO dbo.Notifications (UserID, Title, Message)
        VALUES (
            @LearnerID,
            N'Booking Request Accepted',
            @TutorName + N' accepted your ' + @SubjectName + N' session on '
            + CONVERT(NVARCHAR(10), @BookingDate, 120) + N' ('
            + CONVERT(NVARCHAR(5), @StartTime, 108) + N' - '
            + CONVERT(NVARCHAR(5), @EndTime, 108) + N').'
        );

        COMMIT TRANSACTION;

        SELECT * FROM dbo.vw_BookingDetails WHERE BookingID = @BookingID;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END;
GO

/* ============================================================================
   5. sp_CompleteBooking
   Marks an Accepted booking as Completed and notifies the learner to leave
   a rating and review.
   ============================================================================ */
CREATE OR ALTER PROCEDURE dbo.sp_CompleteBooking
    @BookingID INT,
    @TutorID   INT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    DECLARE @OwnerTutorID  INT;
    DECLARE @LearnerID     INT;
    DECLARE @CurrentStatus NVARCHAR(20);
    DECLARE @TutorName     NVARCHAR(150);
    DECLARE @SubjectName   NVARCHAR(150);

    BEGIN TRY
        BEGIN TRANSACTION;

        SELECT
            @OwnerTutorID  = b.TutorID,
            @LearnerID     = b.LearnerID,
            @CurrentStatus = b.Status,
            @TutorName     = t.FullName,
            @SubjectName   = s.SubjectName
        FROM dbo.Bookings b WITH (UPDLOCK, HOLDLOCK)
        INNER JOIN dbo.Users t ON b.TutorID = t.UserID
        INNER JOIN dbo.Subjects s ON b.SubjectID = s.SubjectID
        WHERE b.BookingID = @BookingID;

        IF @OwnerTutorID IS NULL
            THROW 50030, N'Booking not found.', 1;

        IF @OwnerTutorID <> @TutorID
            THROW 50031, N'Only the assigned tutor can mark this session completed.', 1;

        IF @CurrentStatus <> N'Accepted'
            THROW 50032, N'Only accepted sessions can be marked as completed.', 1;

        UPDATE dbo.Bookings
        SET Status = N'Completed',
            UpdatedAt = SYSUTCDATETIME()
        WHERE BookingID = @BookingID;

        INSERT INTO dbo.Notifications (UserID, Title, Message)
        VALUES (
            @LearnerID,
            N'Session Completed - Leave a Review',
            N'Your ' + @SubjectName + N' session with ' + @TutorName
            + N' has been marked completed. You can now submit a rating and review.'
        );

        COMMIT TRANSACTION;

        SELECT * FROM dbo.vw_BookingDetails WHERE BookingID = @BookingID;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END;
GO

/* ============================================================================
   6. sp_GetStudentDashboard
   Returns dashboard KPIs, upcoming bookings, and recent notifications for a student.
   ============================================================================ */
CREATE OR ALTER PROCEDURE dbo.sp_GetStudentDashboard
    @UserID INT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Today DATE = CAST(DATEADD(minute, 300, SYSUTCDATETIME()) AS DATE);

    /* Result Set 1: KPI summary */
    SELECT
        (SELECT COUNT(*) FROM dbo.Bookings WHERE LearnerID = @UserID OR TutorID = @UserID) AS TotalSessions,
        (SELECT COUNT(*) FROM dbo.Bookings WHERE TutorID = @UserID AND Status = N'Pending') AS IncomingPendingRequests,
        (SELECT COUNT(*) FROM dbo.Bookings WHERE LearnerID = @UserID AND Status = N'Pending') AS OutgoingPendingRequests,
        (SELECT COUNT(*) FROM dbo.Bookings WHERE (LearnerID = @UserID OR TutorID = @UserID) AND Status = N'Pending') AS PendingRequests,
        (SELECT COUNT(*) FROM dbo.Bookings WHERE (LearnerID = @UserID OR TutorID = @UserID) AND Status = N'Accepted' AND BookingDate >= @Today) AS UpcomingSessions,
        (SELECT COUNT(*) FROM dbo.Bookings WHERE (LearnerID = @UserID OR TutorID = @UserID) AND Status = N'Completed') AS CompletedSessions,
        (SELECT COUNT(*) FROM dbo.TutorOfferings WHERE TutorID = @UserID) AS TeachingSubjectsCount,
        (SELECT COUNT(*) FROM dbo.Availability WHERE TutorID = @UserID) AS AvailabilitySlotsCount,
        ISNULL((SELECT AverageRating FROM dbo.vw_TutorRatings WHERE TutorID = @UserID), 0.00) AS AverageRating,
        ISNULL((SELECT ReviewCount FROM dbo.vw_TutorRatings WHERE TutorID = @UserID), 0) AS ReviewCount,
        (SELECT COUNT(*) FROM dbo.Notifications WHERE UserID = @UserID AND IsRead = 0) AS UnreadNotifications;

    /* Result Set 2: Upcoming Accepted or Pending sessions */
    SELECT TOP 6
        *,
        CASE WHEN TutorID = @UserID THEN N'Tutor' ELSE N'Learner' END AS MyRoleInSession
    FROM dbo.vw_BookingDetails
    WHERE (LearnerID = @UserID OR TutorID = @UserID)
      AND Status IN (N'Accepted', N'Pending')
      AND BookingDate >= @Today
    ORDER BY BookingDate ASC, StartTime ASC;

    /* Result Set 3: Recent notifications / activity */
    SELECT TOP 8
        NotificationID,
        Title,
        Message,
        IsRead,
        CreatedAt
    FROM dbo.Notifications
    WHERE UserID = @UserID
    ORDER BY CreatedAt DESC;
END;
GO

/* ============================================================================
   7. sp_GetAdminDashboard
   Returns platform statistics, booking breakdown, top subjects, and recent activity.
   ============================================================================ */
CREATE OR ALTER PROCEDURE dbo.sp_GetAdminDashboard
AS
BEGIN
    SET NOCOUNT ON;

    /* Result Set 1: Summary metrics */
    SELECT * FROM dbo.vw_DashboardStatistics;

    /* Result Set 2: Booking counts by status */
    SELECT
        Status,
        COUNT(*) AS Count
    FROM dbo.Bookings
    GROUP BY Status
    ORDER BY Count DESC;

    /* Result Set 3: Top subjects by tutor offerings and bookings */
    SELECT TOP 8
        s.SubjectID,
        s.SubjectName,
        COUNT(DISTINCT o.OfferingID) AS OfferingCount,
        COUNT(DISTINCT b.BookingID)  AS BookingCount
    FROM dbo.Subjects s
    LEFT JOIN dbo.TutorOfferings o ON s.SubjectID = o.SubjectID
    LEFT JOIN dbo.Bookings b       ON s.SubjectID = b.SubjectID
    GROUP BY s.SubjectID, s.SubjectName
    ORDER BY BookingCount DESC, OfferingCount DESC, s.SubjectName ASC;

    /* Result Set 4: Recent platform activity feed */
    SELECT TOP 12 *
    FROM (
        SELECT
            N'registration' AS ActivityType,
            u.FullName + N' (' + u.RegistrationNumber + N') joined SkillSwap' AS Description,
            u.CreatedAt AS ActivityAt
        FROM dbo.Users u
        WHERE u.Role = N'Student'

        UNION ALL

        SELECT
            N'booking' AS ActivityType,
            l.FullName + N' booked ' + t.FullName + N' for ' + s.SubjectName + N' (' + b.Status + N')' AS Description,
            b.UpdatedAt AS ActivityAt
        FROM dbo.Bookings b
        INNER JOIN dbo.Users l ON b.LearnerID = l.UserID
        INNER JOIN dbo.Users t ON b.TutorID = t.UserID
        INNER JOIN dbo.Subjects s ON b.SubjectID = s.SubjectID

        UNION ALL

        SELECT
            N'review' AS ActivityType,
            l.FullName + N' rated ' + t.FullName + N' ' + CAST(r.Rating AS NVARCHAR(2)) + N'/5 stars' AS Description,
            r.CreatedAt AS ActivityAt
        FROM dbo.Reviews r
        INNER JOIN dbo.Users l ON r.LearnerID = l.UserID
        INNER JOIN dbo.Users t ON r.TutorID = t.UserID
    ) AS PlatformFeed
    ORDER BY ActivityAt DESC;
END;
GO
