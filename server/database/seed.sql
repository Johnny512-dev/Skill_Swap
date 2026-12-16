/* ============================================================================
   SkillSwap - Realistic Seed Data Script (T-SQL)
   Run AFTER schema.sql, views.sql, and procedures.sql.
   Demo Credentials:
     Admin:   admin@skillswap.edu        / Admin@123
     Student: ayesha.khan@skillswap.edu  / Student@123
     (All seeded students share password: Student@123)
   ============================================================================ */

USE SkillSwapDB;
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;
GO

BEGIN TRY
    BEGIN TRANSACTION;

    /* Clear tables in dependency order for repeatable seeding */
    DELETE FROM dbo.Notifications;
    DELETE FROM dbo.Reviews;
    DELETE FROM dbo.Bookings;
    DELETE FROM dbo.Availability;
    DELETE FROM dbo.TutorOfferings;
    DELETE FROM dbo.Subjects;
    DELETE FROM dbo.Users;

    /* Real bcrypt hashes (cost factor 10) */
    DECLARE @AdminHash   NVARCHAR(255) = N'$2b$10$AYuOWSa2hfw/uaFsvBZYpuFdJhQS8IXIMgwm.cwn7gbakqtwiIkd6'; /* Admin@123 */
    DECLARE @StudentHash NVARCHAR(255) = N'$2b$10$usDDFEefrAMq01yRbuq7w.xk7NmbNtoKK5Jqs6DNCvzXRXB5RoPIa'; /* Student@123 */

    /* ========================================================================
       1. Seed Users (1 Admin + 8 University Students)
       ======================================================================== */
    INSERT INTO dbo.Users (FullName, Email, RegistrationNumber, PasswordHash, Role, Bio, Department, ProfileImage, AccountStatus, CreatedAt)
    VALUES
        (N'Dr. Nadia Qureshi', N'admin@skillswap.edu', N'ADM-2026-001', @AdminHash, N'Admin',
         N'Peer Tutoring Program Coordinator overseeing student academic support and platform moderation.',
         N'Academic Affairs', NULL, N'Active', DATEADD(DAY, -90, SYSUTCDATETIME())),

        (N'Ayesha Khan', N'ayesha.khan@skillswap.edu', N'CS-2023-104', @StudentHash, N'Student',
         N'Senior Computer Science undergraduate passionate about relational database design, SQL optimization, and clean full-stack development.',
         N'Computer Science', NULL, N'Active', DATEADD(DAY, -60, SYSUTCDATETIME())),

        (N'Hamza Tariq', N'hamza.tariq@skillswap.edu', N'SE-2023-218', @StudentHash, N'Student',
         N'Software Engineering peer mentor focusing on systems programming, networking protocols, and backend architecture.',
         N'Software Engineering', NULL, N'Active', DATEADD(DAY, -55, SYSUTCDATETIME())),

        (N'Zainab Raza', N'zainab.raza@skillswap.edu', N'MT-2022-045', @StudentHash, N'Student',
         N'Mathematics honours student helping peers build intuition in linear algebra, multivariable calculus, and probability.',
         N'Mathematics', NULL, N'Active', DATEADD(DAY, -50, SYSUTCDATETIME())),

        (N'Bilal Ahmed', N'bilal.ahmed@skillswap.edu', N'EE-2023-089', @StudentHash, N'Student',
         N'Electrical Engineering junior with strong fundamentals in electromagnetism, mechanics, and computer networks.',
         N'Electrical Engineering', NULL, N'Active', DATEADD(DAY, -42, SYSUTCDATETIME())),

        (N'Sara Mahmood', N'sara.mahmood@skillswap.edu', N'CH-2022-031', @StudentHash, N'Student',
         N'Dean''s List Chemistry senior offering structured problem-solving workshops in organic and physical chemistry.',
         N'Chemistry', NULL, N'Active', DATEADD(DAY, -38, SYSUTCDATETIME())),

        (N'Usman Farooq', N'usman.farooq@skillswap.edu', N'EN-2024-012', @StudentHash, N'Student',
         N'English Literature and Technical Writing tutor helping students polish lab reports, essays, and presentations.',
         N'English & Humanities', NULL, N'Active', DATEADD(DAY, -30, SYSUTCDATETIME())),

        (N'Fatima Noor', N'fatima.noor@skillswap.edu', N'DS-2023-156', @StudentHash, N'Student',
         N'Data Science undergraduate specializing in Python, statistical modeling, and relational database normalization.',
         N'Data Science', NULL, N'Active', DATEADD(DAY, -25, SYSUTCDATETIME())),

        (N'Omar Siddiqui', N'omar.siddiqui@skillswap.edu', N'CS-2025-302', @StudentHash, N'Student',
         N'First-year Computer Science student looking to strengthen programming and discrete math foundations.',
         N'Computer Science', NULL, N'Active', DATEADD(DAY, -12, SYSUTCDATETIME()));

    DECLARE @AyeshaID INT = (SELECT UserID FROM dbo.Users WHERE Email = N'ayesha.khan@skillswap.edu');
    DECLARE @HamzaID  INT = (SELECT UserID FROM dbo.Users WHERE Email = N'hamza.tariq@skillswap.edu');
    DECLARE @ZainabID INT = (SELECT UserID FROM dbo.Users WHERE Email = N'zainab.raza@skillswap.edu');
    DECLARE @BilalID  INT = (SELECT UserID FROM dbo.Users WHERE Email = N'bilal.ahmed@skillswap.edu');
    DECLARE @SaraID   INT = (SELECT UserID FROM dbo.Users WHERE Email = N'sara.mahmood@skillswap.edu');
    DECLARE @UsmanID  INT = (SELECT UserID FROM dbo.Users WHERE Email = N'usman.farooq@skillswap.edu');
    DECLARE @FatimaID INT = (SELECT UserID FROM dbo.Users WHERE Email = N'fatima.noor@skillswap.edu');
    DECLARE @OmarID   INT = (SELECT UserID FROM dbo.Users WHERE Email = N'omar.siddiqui@skillswap.edu');

    /* ========================================================================
       2. Seed Subjects
       ======================================================================== */
    INSERT INTO dbo.Subjects (SubjectName, Description)
    VALUES
        (N'Programming', N'Core programming paradigms, problem solving, object-oriented design, and debugging in Python, JavaScript, and C++.'),
        (N'Mathematics', N'Calculus, linear algebra, discrete mathematics, and differential equations for STEM undergraduates.'),
        (N'Physics', N'Classical mechanics, electricity and magnetism, waves, optics, and applied engineering physics.'),
        (N'Chemistry', N'General, organic, and analytical chemistry concepts, stoichiometry, and reaction mechanisms.'),
        (N'Database Systems', N'Entity-relationship modeling, normalization, T-SQL queries, indexing, views, stored procedures, and transactions.'),
        (N'English', N'Academic writing, technical reports, research citations, reading comprehension, and presentation skills.'),
        (N'Computer Networks', N'OSI & TCP/IP models, subnetting, routing protocols, socket programming, and network security basics.'),
        (N'Data Structures & Algorithms', N'Trees, graphs, dynamic programming, sorting algorithms, and Big-O complexity analysis.'),
        (N'Statistics & Probability', N'Probability distributions, hypothesis testing, regression analysis, and statistical inference.'),
        (N'Operating Systems', N'Process scheduling, concurrency, deadlocks, virtual memory, and file systems.');

    DECLARE @SubProg  INT = (SELECT SubjectID FROM dbo.Subjects WHERE SubjectName = N'Programming');
    DECLARE @SubMath  INT = (SELECT SubjectID FROM dbo.Subjects WHERE SubjectName = N'Mathematics');
    DECLARE @SubPhys  INT = (SELECT SubjectID FROM dbo.Subjects WHERE SubjectName = N'Physics');
    DECLARE @SubChem  INT = (SELECT SubjectID FROM dbo.Subjects WHERE SubjectName = N'Chemistry');
    DECLARE @SubDB    INT = (SELECT SubjectID FROM dbo.Subjects WHERE SubjectName = N'Database Systems');
    DECLARE @SubEng   INT = (SELECT SubjectID FROM dbo.Subjects WHERE SubjectName = N'English');
    DECLARE @SubNet   INT = (SELECT SubjectID FROM dbo.Subjects WHERE SubjectName = N'Computer Networks');
    DECLARE @SubDSA   INT = (SELECT SubjectID FROM dbo.Subjects WHERE SubjectName = N'Data Structures & Algorithms');
    DECLARE @SubStats INT = (SELECT SubjectID FROM dbo.Subjects WHERE SubjectName = N'Statistics & Probability');
    DECLARE @SubOS    INT = (SELECT SubjectID FROM dbo.Subjects WHERE SubjectName = N'Operating Systems');

    /* ========================================================================
       3. Seed Tutor Offerings
       ======================================================================== */
    INSERT INTO dbo.TutorOfferings (TutorID, SubjectID, Qualifications, Experience, Description, TeachingPreferences, CreatedAt)
    VALUES
        (@AyeshaID, @SubDB, N'CGPA 3.88 | Grade A in Database Systems', N'3 semesters as Lab Peer Mentor',
         N'Hands-on help with ERD design, 3NF normalization, SQL Server stored procedures, joins, and transactions.',
         N'1-on-1 in Main Library or Study Pods', DATEADD(DAY, -45, SYSUTCDATETIME())),
        (@AyeshaID, @SubProg, N'CGPA 3.88 | Grade A in Programming Fundamentals', N'2 years peer coding workshops',
         N'Beginner-friendly walkthroughs for JavaScript, Python, loops, recursion, and debugging assignments.',
         N'1-on-1 or Small Group (up to 3)', DATEADD(DAY, -44, SYSUTCDATETIME())),

        (@HamzaID, @SubProg, N'CGPA 3.74 | ICPC Regional Finalist', N'2 semesters TA for Intro to Programming',
         N'Clean code structure, modular problem breakdown, and practical project architecture.',
         N'CS Lab 2 or Campus Study Lounge', DATEADD(DAY, -40, SYSUTCDATETIME())),
        (@HamzaID, @SubNet, N'CGPA 3.74 | Grade A- in Computer Networks', N'Led exam prep sessions for 40+ peers',
         N'IPv4 subnetting drills, TCP congestion control, packet tracing, and routing protocol comparisons.',
         N'Whiteboard sessions in Academic Block B', DATEADD(DAY, -38, SYSUTCDATETIME())),
        (@HamzaID, @SubOS, N'CGPA 3.74 | Grade A in Operating Systems', N'1 semester peer tutor',
         N'CPU scheduling algorithms, mutexes, semaphores, paging, and deadlock avoidance.',
         N'1-on-1 Study Room', DATEADD(DAY, -35, SYSUTCDATETIME())),

        (@ZainabID, @SubMath, N'CGPA 3.92 | Mathematics Merit Scholar', N'3 years peer math coaching',
         N'Step-by-step guidance in Calculus I-III, Linear Algebra eigenvalues, and proof techniques.',
         N'Quiet Library Floor 2', DATEADD(DAY, -34, SYSUTCDATETIME())),
        (@ZainabID, @SubStats, N'CGPA 3.92 | Grade A+ in Probability & Statistics', N'2 semesters Peer Learning Center',
         N'Random variables, Bayes theorem, confidence intervals, and ANOVA problem sets.',
         N'1-on-1 or Pair Sessions', DATEADD(DAY, -32, SYSUTCDATETIME())),

        (@BilalID, @SubPhys, N'CGPA 3.69 | Grade A in Applied Physics', N'2 semesters Engineering Help Desk',
         N'Force diagrams, Gauss''s law, circuits, and exam-style numerical problem solving.',
         N'Engineering Commons', DATEADD(DAY, -29, SYSUTCDATETIME())),
        (@BilalID, @SubNet, N'CGPA 3.69 | Cisco NetAcad Distinction', N'1 year lab mentor',
         N'Network layers, VLAN concepts, and socket communication fundamentals.',
         N'1-on-1 in Engineering Block', DATEADD(DAY, -28, SYSUTCDATETIME())),

        (@SaraID, @SubChem, N'CGPA 3.81 | Dean''s List 4 Semesters', N'2 years Organic Chemistry peer tutor',
         N'Reaction mechanisms, stereochemistry, thermodynamics, and lab report calculations.',
         N'Science Reading Room', DATEADD(DAY, -24, SYSUTCDATETIME())),

        (@UsmanID, @SubEng, N'CGPA 3.79 | Writing Center Fellow', N'3 semesters academic writing coach',
         N'Structuring research papers, thesis statements, grammar clarity, and persuasive academic writing.',
         N'Writing Center or Library Cafe', DATEADD(DAY, -20, SYSUTCDATETIME())),

        (@FatimaID, @SubDSA, N'CGPA 3.85 | Grade A in Data Structures', N'2 semesters peer algorithm mentor',
         N'Linked lists, binary trees, BFS/DFS graph traversals, and interview-style coding practice.',
         N'CS Commons', DATEADD(DAY, -18, SYSUTCDATETIME())),
        (@FatimaID, @SubDB, N'CGPA 3.85 | Grade A in Database Systems', N'1 semester SQL workshop lead',
         N'Query optimization, subqueries, window functions, and relational schema normalization.',
         N'1-on-1 in Main Library', DATEADD(DAY, -16, SYSUTCDATETIME()));

    /* ========================================================================
       4. Seed Weekly Availability (0=Sunday ... 6=Saturday)
       ======================================================================== */
    INSERT INTO dbo.Availability (TutorID, DayOfWeek, StartTime, EndTime)
    VALUES
        /* Ayesha: Mon, Tue, Thu, Sat */
        (@AyeshaID, 1, '10:00', '13:00'),
        (@AyeshaID, 2, '14:00', '17:00'),
        (@AyeshaID, 4, '11:00', '14:00'),
        (@AyeshaID, 6, '10:00', '12:00'),

        /* Hamza: Mon, Wed, Fri */
        (@HamzaID, 1, '13:00', '16:00'),
        (@HamzaID, 3, '10:00', '13:00'),
        (@HamzaID, 5, '14:00', '17:00'),

        /* Zainab: Tue, Wed, Thu, Sat */
        (@ZainabID, 2, '09:00', '12:00'),
        (@ZainabID, 3, '14:00', '17:00'),
        (@ZainabID, 4, '10:00', '13:00'),
        (@ZainabID, 6, '11:00', '14:00'),

        /* Bilal: Mon, Thu, Fri */
        (@BilalID, 1, '15:00', '18:00'),
        (@BilalID, 4, '14:00', '17:00'),
        (@BilalID, 5, '10:00', '13:00'),

        /* Sara: Tue, Thu */
        (@SaraID, 2, '11:00', '14:00'),
        (@SaraID, 4, '15:00', '18:00'),

        /* Usman: Mon, Wed, Fri */
        (@UsmanID, 1, '09:00', '12:00'),
        (@UsmanID, 3, '13:00', '16:00'),
        (@UsmanID, 5, '11:00', '14:00'),

        /* Fatima: Tue, Wed, Fri, Sun */
        (@FatimaID, 2, '13:00', '16:00'),
        (@FatimaID, 3, '15:00', '18:00'),
        (@FatimaID, 5, '09:00', '12:00'),
        (@FatimaID, 0, '11:00', '14:00');

    /* ========================================================================
       5. Seed Realistic Bookings (Aligned with Tutor Availability Weekdays!)
       ======================================================================== */
    DECLARE @Today DATE = CAST(DATEADD(minute, 300, SYSUTCDATETIME()) AS DATE);
    DECLARE @TodayDow INT = (DATEPART(WEEKDAY, @Today) + @@DATEFIRST - 1) % 7;

    /* Helper offsets: Next occurrence (>= +2 days) and Past occurrence (<= -3 days) */
    DECLARE @NextMon DATE = DATEADD(DAY, ((1 - @TodayDow + 7) % 7) + 7, @Today);
    DECLARE @NextTue DATE = DATEADD(DAY, ((2 - @TodayDow + 7) % 7) + 7, @Today);
    DECLARE @NextWed DATE = DATEADD(DAY, ((3 - @TodayDow + 7) % 7) + 7, @Today);
    DECLARE @NextThu DATE = DATEADD(DAY, ((4 - @TodayDow + 7) % 7) + 7, @Today);
    DECLARE @NextFri DATE = DATEADD(DAY, ((5 - @TodayDow + 7) % 7) + 7, @Today);

    DECLARE @PastMon DATE = DATEADD(DAY, -7 - ((@TodayDow - 1 + 7) % 7), @Today);
    DECLARE @PastTue DATE = DATEADD(DAY, -7 - ((@TodayDow - 2 + 7) % 7), @Today);
    DECLARE @PastWed DATE = DATEADD(DAY, -14 - ((@TodayDow - 3 + 7) % 7), @Today);
    DECLARE @PastThu DATE = DATEADD(DAY, -10 - ((@TodayDow - 4 + 7) % 7), @Today);
    DECLARE @PastFri DATE = DATEADD(DAY, -14 - ((@TodayDow - 5 + 7) % 7), @Today);

    /* Completed Past Sessions */
    INSERT INTO dbo.Bookings (LearnerID, TutorID, SubjectID, BookingDate, StartTime, EndTime, Message, Status, CreatedAt, UpdatedAt)
    VALUES
        (@OmarID, @AyeshaID, @SubDB, @PastMon, '10:00', '11:00',
         N'Need help understanding 3NF normalization and foreign key constraints for my term project.',
         N'Completed', DATEADD(DAY, -14, SYSUTCDATETIME()), DATEADD(DAY, -7, SYSUTCDATETIME())),

        (@BilalID, @AyeshaID, @SubProg, @PastTue, '14:00', '15:00',
         N'Struggling with async/await and REST API error handling in JavaScript.',
         N'Completed', DATEADD(DAY, -13, SYSUTCDATETIME()), DATEADD(DAY, -6, SYSUTCDATETIME())),

        (@AyeshaID, @ZainabID, @SubMath, @PastTue, '09:00', '10:00',
         N'Reviewing eigenvalues and diagonalization before the Linear Algebra quiz.',
         N'Completed', DATEADD(DAY, -12, SYSUTCDATETIME()), DATEADD(DAY, -5, SYSUTCDATETIME())),

        (@OmarID, @HamzaID, @SubProg, @PastWed, '10:00', '11:00',
         N'Help with recursion and pointer fundamentals.',
         N'Completed', DATEADD(DAY, -20, SYSUTCDATETIME()), DATEADD(DAY, -14, SYSUTCDATETIME())),

        (@SaraID, @UsmanID, @SubEng, @PastFri, '11:00', '12:00',
         N'Feedback on structure and clarity of my chemistry lab report.',
         N'Completed', DATEADD(DAY, -19, SYSUTCDATETIME()), DATEADD(DAY, -14, SYSUTCDATETIME())),

        (@HamzaID, @FatimaID, @SubDSA, @PastWed, '15:00', '16:00',
         N'Dynamic programming state transitions and memoization practice.',
         N'Completed', DATEADD(DAY, -18, SYSUTCDATETIME()), DATEADD(DAY, -13, SYSUTCDATETIME())),

        (@ZainabID, @BilalID, @SubPhys, @PastThu, '14:00', '15:00',
         N'Clarifying electromagnetic induction problems.',
         N'Completed', DATEADD(DAY, -16, SYSUTCDATETIME()), DATEADD(DAY, -10, SYSUTCDATETIME()));

    /* Upcoming Accepted, Pending, Rejected, and Cancelled Bookings */
    INSERT INTO dbo.Bookings (LearnerID, TutorID, SubjectID, BookingDate, StartTime, EndTime, Message, Status, CreatedAt, UpdatedAt)
    VALUES
        (@OmarID, @AyeshaID, @SubDB, @NextTue, '14:00', '15:00',
         N'Would love to go over T-SQL stored procedures and transaction isolation levels.',
         N'Accepted', DATEADD(DAY, -2, SYSUTCDATETIME()), DATEADD(DAY, -1, SYSUTCDATETIME())),

        (@SaraID, @AyeshaID, @SubProg, @NextThu, '11:00', '12:00',
         N'Working on a data parsing script and need advice on structuring functions.',
         N'Pending', DATEADD(DAY, -1, SYSUTCDATETIME()), DATEADD(DAY, -1, SYSUTCDATETIME())),

        (@AyeshaID, @FatimaID, @SubDSA, @NextWed, '15:00', '16:00',
         N'Want to practice shortest-path graph algorithms with you.',
         N'Accepted', DATEADD(DAY, -3, SYSUTCDATETIME()), DATEADD(DAY, -2, SYSUTCDATETIME())),

        (@AyeshaID, @UsmanID, @SubEng, @NextFri, '11:00', '12:00',
         N'Looking for help polishing my database project proposal documentation.',
         N'Pending', DATEADD(HOUR, -12, SYSUTCDATETIME()), DATEADD(HOUR, -12, SYSUTCDATETIME())),

        (@OmarID, @ZainabID, @SubMath, @NextWed, '14:00', '15:00',
         N'Integration by parts and improper integrals revision.',
         N'Pending', DATEADD(HOUR, -6, SYSUTCDATETIME()), DATEADD(HOUR, -6, SYSUTCDATETIME())),

        (@BilalID, @SaraID, @SubChem, @NextThu, '15:00', '16:00',
         N'Electrochemistry cell potential practice problems.',
         N'Cancelled', DATEADD(DAY, -4, SYSUTCDATETIME()), DATEADD(DAY, -2, SYSUTCDATETIME())),

        (@UsmanID, @HamzaID, @SubNet, @NextMon, '13:00', '14:00',
         N'Introductory subnetting walkthrough.',
         N'Rejected', DATEADD(DAY, -5, SYSUTCDATETIME()), DATEADD(DAY, -3, SYSUTCDATETIME()));

    /* ========================================================================
       6. Seed Reviews (Strictly for Completed Bookings)
       ======================================================================== */
    DECLARE @B1 INT = (SELECT BookingID FROM dbo.Bookings WHERE LearnerID = @OmarID   AND TutorID = @AyeshaID AND Status = N'Completed');
    DECLARE @B2 INT = (SELECT BookingID FROM dbo.Bookings WHERE LearnerID = @BilalID  AND TutorID = @AyeshaID AND Status = N'Completed');
    DECLARE @B3 INT = (SELECT BookingID FROM dbo.Bookings WHERE LearnerID = @AyeshaID AND TutorID = @ZainabID AND Status = N'Completed');
    DECLARE @B4 INT = (SELECT BookingID FROM dbo.Bookings WHERE LearnerID = @OmarID   AND TutorID = @HamzaID  AND Status = N'Completed');
    DECLARE @B5 INT = (SELECT BookingID FROM dbo.Bookings WHERE LearnerID = @SaraID   AND TutorID = @UsmanID  AND Status = N'Completed');
    DECLARE @B6 INT = (SELECT BookingID FROM dbo.Bookings WHERE LearnerID = @HamzaID  AND TutorID = @FatimaID AND Status = N'Completed');
    /* Note: Leave @ZainabID -> @BilalID completed booking unreviewed intentionally so a learner can also test leaving a review or see completed unreviewed sessions */

    INSERT INTO dbo.Reviews (BookingID, LearnerID, TutorID, Rating, Comment, CreatedAt)
    VALUES
        (@B1, @OmarID, @AyeshaID, 5,
         N'Ayesha explained normalization with crystal-clear diagrams and helped me fix my foreign key schema in under an hour!',
         DATEADD(DAY, -6, SYSUTCDATETIME())),

        (@B2, @BilalID, @AyeshaID, 5,
         N'Super patient and practical. Walking through real Express routes made everything click immediately.',
         DATEADD(DAY, -5, SYSUTCDATETIME())),

        (@B3, @AyeshaID, @ZainabID, 5,
         N'Zainab breaks down complex linear algebra concepts effortlessly. Scored full marks on the quiz!',
         DATEADD(DAY, -4, SYSUTCDATETIME())),

        (@B4, @OmarID, @HamzaID, 4,
         N'Great debugging tips and clear examples on recursion stack frames.',
         DATEADD(DAY, -12, SYSUTCDATETIME())),

        (@B5, @SaraID, @UsmanID, 5,
         N'Very thoughtful feedback on structuring my technical writing and improving paragraph transitions.',
         DATEADD(DAY, -11, SYSUTCDATETIME())),

        (@B6, @HamzaID, @FatimaID, 5,
         N'Fatima''s step-by-step DP table exercises were super helpful and well-organized.',
         DATEADD(DAY, -10, SYSUTCDATETIME()));

    /* ========================================================================
       7. Seed Notifications
       ======================================================================== */
    INSERT INTO dbo.Notifications (UserID, Title, Message, IsRead, CreatedAt)
    VALUES
        (@AyeshaID, N'New Tutoring Request', N'Sara Mahmood requested a Programming session for next Thursday (11:00 - 12:00).', 0, DATEADD(DAY, -1, SYSUTCDATETIME())),
        (@AyeshaID, N'Booking Request Accepted', N'Fatima Noor accepted your Data Structures & Algorithms session for next Wednesday (15:00 - 16:00).', 0, DATEADD(DAY, -2, SYSUTCDATETIME())),
        (@AyeshaID, N'New 5-Star Review', N'Omar Siddiqui rated your Database Systems session 5/5 stars.', 1, DATEADD(DAY, -6, SYSUTCDATETIME())),
        (@OmarID,   N'Booking Request Accepted', N'Ayesha Khan accepted your Database Systems session for next Tuesday (14:00 - 15:00).', 0, DATEADD(DAY, -1, SYSUTCDATETIME())),
        (@ZainabID, N'New Tutoring Request', N'Omar Siddiqui requested a Mathematics session for next Wednesday (14:00 - 15:00).', 0, DATEADD(HOUR, -6, SYSUTCDATETIME())),
        (@ZainabID, N'Session Completed - Leave a Review', N'Your Physics session with Bilal Ahmed is completed. You can now submit a rating and review.', 0, DATEADD(DAY, -9, SYSUTCDATETIME()));

    COMMIT TRANSACTION;
    PRINT N'SkillSwapDB seed data inserted successfully.';
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0
        ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO
