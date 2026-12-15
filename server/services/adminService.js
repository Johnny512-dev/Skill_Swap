const { getPool, sql } = require('../config/db');
const { AppError } = require('../middleware/errorMiddleware');
const { mapBookingRow } = require('./bookingService');

async function getAdminDashboard() {
  const pool = await getPool();
  const result = await pool.request().execute('dbo.sp_GetAdminDashboard');

  const statsRow = result.recordsets[0]?.[0] || {};
  const statusRows = result.recordsets[1] || [];
  const topSubjectsRows = result.recordsets[2] || [];
  const activityRows = result.recordsets[3] || [];

  return {
    statistics: {
      registeredStudents: Number(statsRow.RegisteredStudents || 0),
      totalStudents: Number(statsRow.TotalStudents || 0),
      activeTutors: Number(statsRow.ActiveTutors || 0),
      availableSubjects: Number(statsRow.AvailableSubjects || 0),
      totalBookings: Number(statsRow.TotalBookings || 0),
      pendingRequests: Number(statsRow.PendingRequests || 0),
      acceptedSessions: Number(statsRow.AcceptedSessions || 0),
      completedSessions: Number(statsRow.CompletedSessions || 0),
      totalReviews: Number(statsRow.TotalReviews || 0)
    },
    bookingsByStatus: statusRows.map((r) => ({
      status: r.Status,
      count: Number(r.Count)
    })),
    topSubjects: topSubjectsRows.map((r) => ({
      subjectId: r.SubjectID,
      subjectName: r.SubjectName,
      offeringCount: Number(r.OfferingCount),
      bookingCount: Number(r.BookingCount)
    })),
    recentActivity: activityRows.map((a, idx) => ({
      id: idx + 1,
      activityType: a.ActivityType,
      description: a.Description,
      activityAt: a.ActivityAt
    }))
  };
}

async function listUsers({ search = '', role = 'Student', status = 'All', page = 1, pageSize = 15 }) {
  const pool = await getPool();
  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedSize = Math.min(50, Math.max(1, Number(pageSize) || 15));
  const offset = (parsedPage - 1) * parsedSize;

  const request = pool.request();
  const conditions = [];

  if (role && role !== 'All') {
    request.input('Role', sql.NVarChar(20), role);
    conditions.push('u.Role = @Role');
  }

  if (status && status !== 'All') {
    request.input('Status', sql.NVarChar(20), status);
    conditions.push('u.AccountStatus = @Status');
  }

  if (search && search.trim()) {
    request.input('SearchPattern', sql.NVarChar(200), `%${search.trim()}%`);
    conditions.push(`(
      u.FullName LIKE @SearchPattern
      OR u.Email LIKE @SearchPattern
      OR u.RegistrationNumber LIKE @SearchPattern
      OR ISNULL(u.Department, N'') LIKE @SearchPattern
    )`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  request.input('Offset', sql.Int, offset);
  request.input('PageSize', sql.Int, parsedSize);

  const result = await request.query(`
    SELECT
      u.UserID,
      u.FullName,
      u.Email,
      u.RegistrationNumber,
      u.Role,
      u.Department,
      u.ProfileImage,
      u.AccountStatus,
      u.CreatedAt,
      COUNT(DISTINCT o.OfferingID) AS OfferingCount,
      (SELECT COUNT(*) FROM dbo.Bookings b WHERE b.LearnerID = u.UserID OR b.TutorID = u.UserID) AS BookingCount,
      COUNT(*) OVER() AS TotalCount
    FROM dbo.Users u
    LEFT JOIN dbo.TutorOfferings o ON u.UserID = o.TutorID
    ${whereClause}
    GROUP BY
      u.UserID, u.FullName, u.Email, u.RegistrationNumber,
      u.Role, u.Department, u.ProfileImage, u.AccountStatus, u.CreatedAt
    ORDER BY u.CreatedAt DESC
    OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY
  `);

  const rows = result.recordset;
  const totalCount = rows.length > 0 ? Number(rows[0].TotalCount) : 0;

  return {
    users: rows.map((u) => ({
      userId: u.UserID,
      fullName: u.FullName,
      email: u.Email,
      registrationNumber: u.RegistrationNumber,
      role: u.Role,
      department: u.Department,
      profileImage: u.ProfileImage,
      accountStatus: u.AccountStatus,
      createdAt: u.CreatedAt,
      offeringCount: Number(u.OfferingCount || 0),
      bookingCount: Number(u.BookingCount || 0)
    })),
    pagination: {
      page: parsedPage,
      pageSize: parsedSize,
      totalCount,
      totalPages: Math.max(1, Math.ceil(totalCount / parsedSize))
    }
  };
}

async function updateUserStatus(adminUserId, targetUserId, accountStatus) {
  if (adminUserId === targetUserId) {
    throw new AppError('Administrators cannot change their own account status.', 400);
  }

  const pool = await getPool();
  const result = await pool
    .request()
    .input('UserID', sql.Int, targetUserId)
    .input('AccountStatus', sql.NVarChar(20), accountStatus)
    .query(`
      UPDATE dbo.Users
      SET AccountStatus = @AccountStatus, UpdatedAt = SYSUTCDATETIME()
      OUTPUT
        INSERTED.UserID,
        INSERTED.FullName,
        INSERTED.Email,
        INSERTED.RegistrationNumber,
        INSERTED.Role,
        INSERTED.Department,
        INSERTED.AccountStatus
      WHERE UserID = @UserID
    `);

  const updated = result.recordset[0];
  if (!updated) {
    throw new AppError('User account not found.', 404);
  }

  return {
    userId: updated.UserID,
    fullName: updated.FullName,
    email: updated.Email,
    registrationNumber: updated.RegistrationNumber,
    role: updated.Role,
    department: updated.Department,
    accountStatus: updated.AccountStatus
  };
}

async function listTutorOfferings({ search = '', subjectId = null, page = 1, pageSize = 15 }) {
  const pool = await getPool();
  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedSize = Math.min(50, Math.max(1, Number(pageSize) || 15));
  const offset = (parsedPage - 1) * parsedSize;

  const request = pool.request();
  const conditions = [];

  if (subjectId) {
    request.input('SubjectID', sql.Int, Number(subjectId));
    conditions.push('o.SubjectID = @SubjectID');
  }

  if (search && search.trim()) {
    request.input('SearchPattern', sql.NVarChar(200), `%${search.trim()}%`);
    conditions.push(`(
      u.FullName LIKE @SearchPattern
      OR u.Email LIKE @SearchPattern
      OR u.RegistrationNumber LIKE @SearchPattern
      OR s.SubjectName LIKE @SearchPattern
      OR ISNULL(o.Qualifications, N'') LIKE @SearchPattern
    )`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  request.input('Offset', sql.Int, offset);
  request.input('PageSize', sql.Int, parsedSize);

  const result = await request.query(`
    SELECT
      o.OfferingID,
      o.TutorID,
      u.FullName AS TutorName,
      u.Email AS TutorEmail,
      u.RegistrationNumber,
      u.Department,
      u.AccountStatus,
      o.SubjectID,
      s.SubjectName,
      o.Qualifications,
      o.Experience,
      o.Description,
      o.TeachingPreferences,
      o.CreatedAt,
      ISNULL(vr.AverageRating, 0.00) AS AverageRating,
      ISNULL(vr.ReviewCount, 0) AS ReviewCount,
      COUNT(*) OVER() AS TotalCount
    FROM dbo.TutorOfferings o
    INNER JOIN dbo.Users u ON o.TutorID = u.UserID
    INNER JOIN dbo.Subjects s ON o.SubjectID = s.SubjectID
    LEFT JOIN dbo.vw_TutorRatings vr ON o.TutorID = vr.TutorID
    ${whereClause}
    ORDER BY o.CreatedAt DESC
    OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY
  `);

  const rows = result.recordset;
  const totalCount = rows.length > 0 ? Number(rows[0].TotalCount) : 0;

  return {
    offerings: rows.map((r) => ({
      offeringId: r.OfferingID,
      tutorId: r.TutorID,
      tutorName: r.TutorName,
      tutorEmail: r.TutorEmail,
      registrationNumber: r.RegistrationNumber,
      department: r.Department,
      accountStatus: r.AccountStatus,
      subjectId: r.SubjectID,
      subjectName: r.SubjectName,
      qualifications: r.Qualifications,
      experience: r.Experience,
      description: r.Description,
      teachingPreferences: r.TeachingPreferences,
      averageRating: Number(r.AverageRating || 0),
      reviewCount: Number(r.ReviewCount || 0),
      createdAt: r.CreatedAt
    })),
    pagination: {
      page: parsedPage,
      pageSize: parsedSize,
      totalCount,
      totalPages: Math.max(1, Math.ceil(totalCount / parsedSize))
    }
  };
}

async function listBookings({ search = '', status = 'All', page = 1, pageSize = 15 }) {
  const pool = await getPool();
  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedSize = Math.min(50, Math.max(1, Number(pageSize) || 15));
  const offset = (parsedPage - 1) * parsedSize;

  const request = pool.request();
  const conditions = [];

  if (status && status !== 'All') {
    request.input('Status', sql.NVarChar(20), status);
    conditions.push('Status = @Status');
  }

  if (search && search.trim()) {
    request.input('SearchPattern', sql.NVarChar(200), `%${search.trim()}%`);
    conditions.push(`(
      LearnerName LIKE @SearchPattern
      OR TutorName LIKE @SearchPattern
      OR SubjectName LIKE @SearchPattern
    )`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  request.input('Offset', sql.Int, offset);
  request.input('PageSize', sql.Int, parsedSize);

  const result = await request.query(`
    SELECT
      *,
      COUNT(*) OVER() AS TotalCount
    FROM dbo.vw_BookingDetails
    ${whereClause}
    ORDER BY BookingDate DESC, CreatedAt DESC
    OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY
  `);

  const rows = result.recordset;
  const totalCount = rows.length > 0 ? Number(rows[0].TotalCount) : 0;

  return {
    bookings: rows.map(mapBookingRow),
    pagination: {
      page: parsedPage,
      pageSize: parsedSize,
      totalCount,
      totalPages: Math.max(1, Math.ceil(totalCount / parsedSize))
    }
  };
}

async function listReviews({ search = '', rating = null, page = 1, pageSize = 15 }) {
  const pool = await getPool();
  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedSize = Math.min(50, Math.max(1, Number(pageSize) || 15));
  const offset = (parsedPage - 1) * parsedSize;

  const request = pool.request();
  const conditions = [];

  if (rating) {
    request.input('Rating', sql.Int, Number(rating));
    conditions.push('r.Rating = @Rating');
  }

  if (search && search.trim()) {
    request.input('SearchPattern', sql.NVarChar(200), `%${search.trim()}%`);
    conditions.push(`(
      l.FullName LIKE @SearchPattern
      OR t.FullName LIKE @SearchPattern
      OR s.SubjectName LIKE @SearchPattern
      OR ISNULL(r.Comment, N'') LIKE @SearchPattern
    )`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  request.input('Offset', sql.Int, offset);
  request.input('PageSize', sql.Int, parsedSize);

  const result = await request.query(`
    SELECT
      r.ReviewID,
      r.BookingID,
      r.Rating,
      r.Comment,
      r.CreatedAt,
      l.UserID AS LearnerID,
      l.FullName AS LearnerName,
      t.UserID AS TutorID,
      t.FullName AS TutorName,
      s.SubjectName,
      COUNT(*) OVER() AS TotalCount
    FROM dbo.Reviews r
    INNER JOIN dbo.Users l ON r.LearnerID = l.UserID
    INNER JOIN dbo.Users t ON r.TutorID = t.UserID
    INNER JOIN dbo.Bookings b ON r.BookingID = b.BookingID
    INNER JOIN dbo.Subjects s ON b.SubjectID = s.SubjectID
    ${whereClause}
    ORDER BY r.CreatedAt DESC
    OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY
  `);

  const rows = result.recordset;
  const totalCount = rows.length > 0 ? Number(rows[0].TotalCount) : 0;

  return {
    reviews: rows.map((r) => ({
      reviewId: r.ReviewID,
      bookingId: r.BookingID,
      rating: r.Rating,
      comment: r.Comment,
      createdAt: r.CreatedAt,
      learnerId: r.LearnerID,
      learnerName: r.LearnerName,
      tutorId: r.TutorID,
      tutorName: r.TutorName,
      subjectName: r.SubjectName
    })),
    pagination: {
      page: parsedPage,
      pageSize: parsedSize,
      totalCount,
      totalPages: Math.max(1, Math.ceil(totalCount / parsedSize))
    }
  };
}

async function deleteReview(reviewId) {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    const existingRes = await new sql.Request(transaction)
      .input('ReviewID', sql.Int, reviewId)
      .query(`
        SELECT ReviewID, LearnerID, TutorID
        FROM dbo.Reviews WITH (UPDLOCK, HOLDLOCK)
        WHERE ReviewID = @ReviewID
      `);

    const review = existingRes.recordset[0];
    if (!review) {
      throw new AppError('Review not found.', 404);
    }

    await new sql.Request(transaction)
      .input('ReviewID', sql.Int, reviewId)
      .query('DELETE FROM dbo.Reviews WHERE ReviewID = @ReviewID');

    await new sql.Request(transaction)
      .input('UserID', sql.Int, review.LearnerID)
      .input('Title', sql.NVarChar(200), 'Review Removed by Moderator')
      .input(
        'Message',
        sql.NVarChar(sql.MAX),
        'One of your submitted reviews was removed during moderation for violating community guidelines.'
      )
      .query(`
        INSERT INTO dbo.Notifications (UserID, Title, Message)
        VALUES (@UserID, @Title, @Message)
      `);

    await transaction.commit();
  } catch (err) {
    await transaction.rollback().catch(() => {});
    throw err;
  }
}

module.exports = {
  getAdminDashboard,
  listUsers,
  updateUserStatus,
  listTutorOfferings,
  listBookings,
  listReviews,
  deleteReview
};
