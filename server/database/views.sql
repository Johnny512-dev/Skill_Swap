/* ============================================================================
   SkillSwap - Database Views (T-SQL)
   ============================================================================ */

USE SkillSwapDB;
GO

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

/* 1. vw_TutorProfiles: Tutor information joined with offerings and subjects */
CREATE OR ALTER VIEW dbo.vw_TutorProfiles
AS
SELECT
    u.UserID                 AS TutorID,
    u.FullName               AS FullName,
    u.Department             AS Department,
    u.Bio                    AS Bio,
    u.ProfileImage           AS ProfileImage,
    u.AccountStatus          AS AccountStatus,
    u.CreatedAt              AS MemberSince,
    o.OfferingID             AS OfferingID,
    s.SubjectID              AS SubjectID,
    s.SubjectName            AS SubjectName,
    s.Description            AS SubjectDescription,
    o.Qualifications         AS Qualifications,
    o.Experience             AS Experience,
    o.Description            AS OfferingDescription,
    o.TeachingPreferences    AS TeachingPreferences,
    o.CreatedAt              AS OfferingCreatedAt,
    o.UpdatedAt              AS OfferingUpdatedAt
FROM dbo.Users u
INNER JOIN dbo.TutorOfferings o ON u.UserID = o.TutorID
INNER JOIN dbo.Subjects s ON o.SubjectID = s.SubjectID
WHERE u.Role = N'Student'
  AND u.AccountStatus = N'Active';
GO

/* 2. vw_TutorRatings: Average rating and review count per student/tutor */
CREATE OR ALTER VIEW dbo.vw_TutorRatings
AS
SELECT
    u.UserID AS TutorID,
    CAST(ISNULL(AVG(CAST(r.Rating AS DECIMAL(4, 2))), 0.00) AS DECIMAL(3, 2)) AS AverageRating,
    COUNT(r.ReviewID) AS ReviewCount
FROM dbo.Users u
LEFT JOIN dbo.Reviews r ON u.UserID = r.TutorID
GROUP BY u.UserID;
GO

/* 3. vw_BookingDetails: Complete booking records with participant and review info */
CREATE OR ALTER VIEW dbo.vw_BookingDetails
AS
SELECT
    b.BookingID,
    b.LearnerID,
    l.FullName          AS LearnerName,
    l.Department        AS LearnerDepartment,
    l.ProfileImage      AS LearnerProfileImage,
    b.TutorID,
    t.FullName          AS TutorName,
    t.Department        AS TutorDepartment,
    t.ProfileImage      AS TutorProfileImage,
    b.SubjectID,
    s.SubjectName,
    b.BookingDate,
    CONVERT(VARCHAR(5), b.StartTime, 108) AS StartTime,
    CONVERT(VARCHAR(5), b.EndTime, 108)   AS EndTime,
    b.Message,
    b.Status,
    b.CreatedAt,
    b.UpdatedAt,
    r.ReviewID,
    r.Rating            AS ReviewRating,
    r.Comment           AS ReviewComment,
    r.CreatedAt         AS ReviewCreatedAt
FROM dbo.Bookings b
INNER JOIN dbo.Users l    ON b.LearnerID = l.UserID
INNER JOIN dbo.Users t    ON b.TutorID   = t.UserID
INNER JOIN dbo.Subjects s ON b.SubjectID = s.SubjectID
LEFT JOIN dbo.Reviews r   ON b.BookingID = r.BookingID;
GO

/* 4. vw_DashboardStatistics: Real-time platform-wide metrics */
CREATE OR ALTER VIEW dbo.vw_DashboardStatistics
AS
SELECT
    (SELECT COUNT(*) FROM dbo.Users WHERE Role = N'Student' AND AccountStatus = N'Active') AS RegisteredStudents,
    (SELECT COUNT(*) FROM dbo.Users WHERE Role = N'Student') AS TotalStudents,
    (SELECT COUNT(DISTINCT o.TutorID)
       FROM dbo.TutorOfferings o
       INNER JOIN dbo.Users u ON o.TutorID = u.UserID
      WHERE u.Role = N'Student' AND u.AccountStatus = N'Active') AS ActiveTutors,
    (SELECT COUNT(*) FROM dbo.Subjects) AS AvailableSubjects,
    (SELECT COUNT(*) FROM dbo.Bookings) AS TotalBookings,
    (SELECT COUNT(*) FROM dbo.Bookings WHERE Status = N'Pending') AS PendingRequests,
    (SELECT COUNT(*) FROM dbo.Bookings WHERE Status = N'Accepted') AS AcceptedSessions,
    (SELECT COUNT(*) FROM dbo.Bookings WHERE Status = N'Completed') AS CompletedSessions,
    (SELECT COUNT(*) FROM dbo.Reviews) AS TotalReviews;
GO
