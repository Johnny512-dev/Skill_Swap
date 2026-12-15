const { getPool, sql } = require('../config/db');
const { formatSqlDate } = require('./bookingService');

async function getPublicOverview() {
  const pool = await getPool();

  const [statsRes, featuredTutorsRes, subjectsRes] = await Promise.all([
    pool.request().query('SELECT * FROM dbo.vw_DashboardStatistics'),
    pool.request().query(`
      SELECT TOP 4
        u.UserID AS TutorID,
        u.FullName,
        u.Department,
        u.Bio,
        u.ProfileImage,
        ISNULL(vr.AverageRating, 0.00) AS AverageRating,
        ISNULL(vr.ReviewCount, 0) AS ReviewCount
      FROM dbo.Users u
      INNER JOIN dbo.vw_TutorRatings vr ON u.UserID = vr.TutorID
      WHERE u.Role = N'Student'
        AND u.AccountStatus = N'Active'
        AND EXISTS (SELECT 1 FROM dbo.TutorOfferings o WHERE o.TutorID = u.UserID)
      ORDER BY vr.AverageRating DESC, vr.ReviewCount DESC, u.CreatedAt ASC
    `),
    pool.request().query(`
      SELECT
        s.SubjectID,
        s.SubjectName,
        s.Description,
        COUNT(DISTINCT CASE WHEN u.AccountStatus = N'Active' THEN o.TutorID END) AS TutorCount
      FROM dbo.Subjects s
      LEFT JOIN dbo.TutorOfferings o ON s.SubjectID = o.SubjectID
      LEFT JOIN dbo.Users u ON o.TutorID = u.UserID
      GROUP BY s.SubjectID, s.SubjectName, s.Description
      ORDER BY TutorCount DESC, s.SubjectName ASC
    `)
  ]);

  const tutorIds = featuredTutorsRes.recordset.map((t) => t.TutorID);
  const offeringsMap = new Map();

  if (tutorIds.length > 0) {
    const offeringsRes = await pool.request().query(`
      SELECT
        o.TutorID,
        o.SubjectID,
        s.SubjectName,
        o.Qualifications
      FROM dbo.TutorOfferings o
      INNER JOIN dbo.Subjects s ON o.SubjectID = s.SubjectID
      WHERE o.TutorID IN (${tutorIds.join(',')})
      ORDER BY s.SubjectName ASC
    `);

    for (const row of offeringsRes.recordset) {
      if (!offeringsMap.has(row.TutorID)) {
        offeringsMap.set(row.TutorID, []);
      }
      offeringsMap.get(row.TutorID).push({
        subjectId: row.SubjectID,
        subjectName: row.SubjectName,
        qualifications: row.Qualifications
      });
    }
  }

  const sRow = statsRes.recordset[0] || {};
  return {
    statistics: {
      registeredStudents: Number(sRow.RegisteredStudents || 0),
      activeTutors: Number(sRow.ActiveTutors || 0),
      availableSubjects: Number(sRow.AvailableSubjects || 0),
      completedSessions: Number(sRow.CompletedSessions || 0)
    },
    featuredTutors: featuredTutorsRes.recordset.map((t) => ({
      tutorId: t.TutorID,
      fullName: t.FullName,
      department: t.Department,
      bio: t.Bio,
      profileImage: t.ProfileImage,
      averageRating: Number(t.AverageRating || 0),
      reviewCount: Number(t.ReviewCount || 0),
      subjects: offeringsMap.get(t.TutorID) || []
    })),
    popularSubjects: subjectsRes.recordset.map((s) => ({
      subjectId: s.SubjectID,
      subjectName: s.SubjectName,
      description: s.Description,
      tutorCount: Number(s.TutorCount || 0)
    }))
  };
}

async function getStudentDashboard(userId) {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('UserID', sql.Int, userId)
    .execute('dbo.sp_GetStudentDashboard');

  const kpi = result.recordsets[0]?.[0] || {};
  const upcoming = result.recordsets[1] || [];
  const notifications = result.recordsets[2] || [];

  return {
    summary: {
      totalSessions: Number(kpi.TotalSessions || 0),
      incomingPendingRequests: Number(kpi.IncomingPendingRequests || 0),
      outgoingPendingRequests: Number(kpi.OutgoingPendingRequests || 0),
      pendingRequests: Number(kpi.PendingRequests || 0),
      upcomingSessions: Number(kpi.UpcomingSessions || 0),
      completedSessions: Number(kpi.CompletedSessions || 0),
      teachingSubjectsCount: Number(kpi.TeachingSubjectsCount || 0),
      availabilitySlotsCount: Number(kpi.AvailabilitySlotsCount || 0),
      averageRating: Number(kpi.AverageRating || 0),
      reviewCount: Number(kpi.ReviewCount || 0),
      unreadNotifications: Number(kpi.UnreadNotifications || 0)
    },
    upcomingBookings: upcoming.map((b) => ({
      bookingId: b.BookingID,
      learnerId: b.LearnerID,
      learnerName: b.LearnerName,
      learnerDepartment: b.LearnerDepartment,
      tutorId: b.TutorID,
      tutorName: b.TutorName,
      tutorDepartment: b.TutorDepartment,
      subjectId: b.SubjectID,
      subjectName: b.SubjectName,
      bookingDate: formatSqlDate(b.BookingDate),
      startTime: b.StartTime,
      endTime: b.EndTime,
      status: b.Status,
      myRoleInSession: b.MyRoleInSession
    })),
    recentActivities: notifications.map((n) => ({
      notificationId: n.NotificationID,
      title: n.Title,
      message: n.Message,
      isRead: Boolean(n.IsRead),
      createdAt: n.CreatedAt
    }))
  };
}

async function getNotifications(userId) {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('UserID', sql.Int, userId)
    .query(`
      SELECT TOP 30
        NotificationID,
        Title,
        Message,
        IsRead,
        CreatedAt
      FROM dbo.Notifications
      WHERE UserID = @UserID
      ORDER BY CreatedAt DESC
    `);

  const notifications = result.recordset.map((n) => ({
    notificationId: n.NotificationID,
    title: n.Title,
    message: n.Message,
    isRead: Boolean(n.IsRead),
    createdAt: n.CreatedAt
  }));

  return {
    notifications,
    unreadCount: notifications.filter((n) => !n.isRead).length
  };
}

async function markNotificationRead(userId, notificationId) {
  const pool = await getPool();
  await pool
    .request()
    .input('NotificationID', sql.Int, notificationId)
    .input('UserID', sql.Int, userId)
    .query(`
      UPDATE dbo.Notifications
      SET IsRead = 1
      WHERE NotificationID = @NotificationID AND UserID = @UserID
    `);
}

async function markAllNotificationsRead(userId) {
  const pool = await getPool();
  await pool
    .request()
    .input('UserID', sql.Int, userId)
    .query(`
      UPDATE dbo.Notifications
      SET IsRead = 1
      WHERE UserID = @UserID AND IsRead = 0
    `);
}

module.exports = {
  getPublicOverview,
  getStudentDashboard,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead
};
