const { getPool, sql } = require('../config/db');
const { AppError } = require('../middleware/errorMiddleware');

/**
 * Searches, filters, sorts, and paginates active tutors via sp_GetAvailableTutors.
 */
async function searchTutors({
  search = '',
  subjectId = null,
  dayOfWeek = null,
  minRating = null,
  sortBy = 'highest_rated',
  page = 1,
  pageSize = 9
}) {
  const pool = await getPool();
  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedPageSize = Math.min(50, Math.max(1, Number(pageSize) || 9));

  const result = await pool
    .request()
    .input('Search', sql.NVarChar(150), search ? search.trim() : null)
    .input('SubjectId', sql.Int, subjectId ? Number(subjectId) : null)
    .input('DayOfWeek', sql.TinyInt, dayOfWeek !== null && dayOfWeek !== '' ? Number(dayOfWeek) : null)
    .input('MinRating', sql.Decimal(3, 2), minRating !== null && minRating !== '' ? Number(minRating) : null)
    .input('SortBy', sql.NVarChar(30), sortBy || 'highest_rated')
    .input('Page', sql.Int, parsedPage)
    .input('PageSize', sql.Int, parsedPageSize)
    .execute('dbo.sp_GetAvailableTutors');

  const tutorRows = result.recordsets[0] || [];
  const offeringRows = result.recordsets[1] || [];
  const availabilityRows = result.recordsets[2] || [];

  const offeringsByTutor = new Map();
  for (const row of offeringRows) {
    if (!offeringsByTutor.has(row.TutorID)) {
      offeringsByTutor.set(row.TutorID, []);
    }
    offeringsByTutor.get(row.TutorID).push({
      offeringId: row.OfferingID,
      subjectId: row.SubjectID,
      subjectName: row.SubjectName,
      qualifications: row.Qualifications,
      experience: row.Experience,
      description: row.Description,
      teachingPreferences: row.TeachingPreferences
    });
  }

  const availabilityByTutor = new Map();
  for (const row of availabilityRows) {
    if (!availabilityByTutor.has(row.TutorID)) {
      availabilityByTutor.set(row.TutorID, []);
    }
    availabilityByTutor.get(row.TutorID).push({
      availabilityId: row.AvailabilityID,
      dayOfWeek: row.DayOfWeek,
      startTime: row.StartTime,
      endTime: row.EndTime
    });
  }

  const totalCount = tutorRows.length > 0 ? Number(tutorRows[0].TotalCount) : 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / parsedPageSize));

  const items = tutorRows.map((t) => ({
    tutorId: t.TutorID,
    fullName: t.FullName,
    department: t.Department,
    bio: t.Bio,
    profileImage: t.ProfileImage,
    memberSince: t.MemberSince,
    averageRating: Number(t.AverageRating || 0),
    reviewCount: Number(t.ReviewCount || 0),
    subjectCount: Number(t.SubjectCount || 0),
    availabilityCount: Number(t.AvailabilityCount || 0),
    offerings: offeringsByTutor.get(t.TutorID) || [],
    availability: availabilityByTutor.get(t.TutorID) || []
  }));

  return {
    tutors: items,
    pagination: {
      page: parsedPage,
      pageSize: parsedPageSize,
      totalCount,
      totalPages
    }
  };
}

/**
 * Returns a public tutor profile without exposing private contact or registration fields.
 */
async function getTutorProfileById(tutorId) {
  const pool = await getPool();

  const userRes = await pool
    .request()
    .input('TutorID', sql.Int, tutorId)
    .query(`
      SELECT
        u.UserID,
        u.FullName,
        u.Department,
        u.Bio,
        u.ProfileImage,
        u.CreatedAt,
        ISNULL(vr.AverageRating, 0.00) AS AverageRating,
        ISNULL(vr.ReviewCount, 0) AS ReviewCount
      FROM dbo.Users u
      LEFT JOIN dbo.vw_TutorRatings vr ON u.UserID = vr.TutorID
      WHERE u.UserID = @TutorID
        AND u.Role = N'Student'
        AND u.AccountStatus = N'Active'
    `);

  const tutorRow = userRes.recordset[0];
  if (!tutorRow) {
    throw new AppError('Tutor profile not found.', 404);
  }

  const [offeringsRes, availabilityRes, reviewsRes] = await Promise.all([
    pool
      .request()
      .input('TutorID', sql.Int, tutorId)
      .query(`
        SELECT
          o.OfferingID,
          o.SubjectID,
          s.SubjectName,
          s.Description AS SubjectDescription,
          o.Qualifications,
          o.Experience,
          o.Description,
          o.TeachingPreferences,
          o.CreatedAt,
          o.UpdatedAt
        FROM dbo.TutorOfferings o
        INNER JOIN dbo.Subjects s ON o.SubjectID = s.SubjectID
        WHERE o.TutorID = @TutorID
        ORDER BY s.SubjectName ASC
      `),
    pool
      .request()
      .input('TutorID', sql.Int, tutorId)
      .query(`
        SELECT
          AvailabilityID,
          DayOfWeek,
          CONVERT(VARCHAR(5), StartTime, 108) AS StartTime,
          CONVERT(VARCHAR(5), EndTime, 108) AS EndTime
        FROM dbo.Availability
        WHERE TutorID = @TutorID
        ORDER BY DayOfWeek ASC, StartTime ASC
      `),
    pool
      .request()
      .input('TutorID', sql.Int, tutorId)
      .query(`
        SELECT
          r.ReviewID,
          r.BookingID,
          r.Rating,
          r.Comment,
          r.CreatedAt,
          l.FullName AS LearnerName,
          l.Department AS LearnerDepartment,
          l.ProfileImage AS LearnerProfileImage,
          s.SubjectName
        FROM dbo.Reviews r
        INNER JOIN dbo.Users l ON r.LearnerID = l.UserID
        INNER JOIN dbo.Bookings b ON r.BookingID = b.BookingID
        INNER JOIN dbo.Subjects s ON b.SubjectID = s.SubjectID
        WHERE r.TutorID = @TutorID
        ORDER BY r.CreatedAt DESC
      `)
  ]);

  return {
    tutorId: tutorRow.UserID,
    fullName: tutorRow.FullName,
    department: tutorRow.Department,
    bio: tutorRow.Bio,
    profileImage: tutorRow.ProfileImage,
    memberSince: tutorRow.CreatedAt,
    averageRating: Number(tutorRow.AverageRating || 0),
    reviewCount: Number(tutorRow.ReviewCount || 0),
    offerings: offeringsRes.recordset.map((o) => ({
      offeringId: o.OfferingID,
      subjectId: o.SubjectID,
      subjectName: o.SubjectName,
      subjectDescription: o.SubjectDescription,
      qualifications: o.Qualifications,
      experience: o.Experience,
      description: o.Description,
      teachingPreferences: o.TeachingPreferences,
      createdAt: o.CreatedAt,
      updatedAt: o.UpdatedAt
    })),
    availability: availabilityRes.recordset.map((a) => ({
      availabilityId: a.AvailabilityID,
      dayOfWeek: a.DayOfWeek,
      startTime: a.StartTime,
      endTime: a.EndTime
    })),
    reviews: reviewsRes.recordset.map((r) => ({
      reviewId: r.ReviewID,
      bookingId: r.BookingID,
      rating: r.Rating,
      comment: r.Comment,
      createdAt: r.CreatedAt,
      learnerName: r.LearnerName,
      learnerDepartment: r.LearnerDepartment,
      learnerProfileImage: r.LearnerProfileImage,
      subjectName: r.SubjectName
    }))
  };
}

async function getMyOfferings(tutorId) {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('TutorID', sql.Int, tutorId)
    .query(`
      SELECT
        o.OfferingID,
        o.SubjectID,
        s.SubjectName,
        o.Qualifications,
        o.Experience,
        o.Description,
        o.TeachingPreferences,
        o.CreatedAt,
        o.UpdatedAt
      FROM dbo.TutorOfferings o
      INNER JOIN dbo.Subjects s ON o.SubjectID = s.SubjectID
      WHERE o.TutorID = @TutorID
      ORDER BY o.CreatedAt DESC
    `);

  return result.recordset.map((o) => ({
    offeringId: o.OfferingID,
    subjectId: o.SubjectID,
    subjectName: o.SubjectName,
    qualifications: o.Qualifications,
    experience: o.Experience,
    description: o.Description,
    teachingPreferences: o.TeachingPreferences,
    createdAt: o.CreatedAt,
    updatedAt: o.UpdatedAt
  }));
}

async function createOffering(tutorId, { subjectId, qualifications, experience, description, teachingPreferences }) {
  const pool = await getPool();

  const subjectRes = await pool
    .request()
    .input('SubjectID', sql.Int, subjectId)
    .query('SELECT SubjectID, SubjectName FROM dbo.Subjects WHERE SubjectID = @SubjectID');

  const subject = subjectRes.recordset[0];
  if (!subject) {
    throw new AppError('Selected subject does not exist.', 404);
  }

  const dupRes = await pool
    .request()
    .input('TutorID', sql.Int, tutorId)
    .input('SubjectID', sql.Int, subjectId)
    .query('SELECT OfferingID FROM dbo.TutorOfferings WHERE TutorID = @TutorID AND SubjectID = @SubjectID');

  if (dupRes.recordset.length > 0) {
    throw new AppError(`You already offer tutoring for ${subject.SubjectName}. You can edit your existing offering instead.`, 409);
  }

  const insertRes = await pool
    .request()
    .input('TutorID', sql.Int, tutorId)
    .input('SubjectID', sql.Int, subjectId)
    .input('Qualifications', sql.NVarChar(255), qualifications ? qualifications.trim() : null)
    .input('Experience', sql.NVarChar(255), experience ? experience.trim() : null)
    .input('Description', sql.NVarChar(sql.MAX), description ? description.trim() : null)
    .input('TeachingPreferences', sql.NVarChar(255), teachingPreferences ? teachingPreferences.trim() : null)
    .query(`
      INSERT INTO dbo.TutorOfferings (TutorID, SubjectID, Qualifications, Experience, Description, TeachingPreferences)
      OUTPUT INSERTED.*
      VALUES (@TutorID, @SubjectID, @Qualifications, @Experience, @Description, @TeachingPreferences)
    `);

  const row = insertRes.recordset[0];
  return {
    offeringId: row.OfferingID,
    subjectId: row.SubjectID,
    subjectName: subject.SubjectName,
    qualifications: row.Qualifications,
    experience: row.Experience,
    description: row.Description,
    teachingPreferences: row.TeachingPreferences,
    createdAt: row.CreatedAt,
    updatedAt: row.UpdatedAt
  };
}

async function updateOffering(tutorId, offeringId, { qualifications, experience, description, teachingPreferences }) {
  const pool = await getPool();

  const existingRes = await pool
    .request()
    .input('OfferingID', sql.Int, offeringId)
    .query('SELECT OfferingID, TutorID, SubjectID FROM dbo.TutorOfferings WHERE OfferingID = @OfferingID');

  const existing = existingRes.recordset[0];
  if (!existing) {
    throw new AppError('Tutor offering not found.', 404);
  }
  if (existing.TutorID !== tutorId) {
    throw new AppError('You are not authorized to edit this offering.', 403);
  }

  const updateRes = await pool
    .request()
    .input('OfferingID', sql.Int, offeringId)
    .input('Qualifications', sql.NVarChar(255), qualifications ? qualifications.trim() : null)
    .input('Experience', sql.NVarChar(255), experience ? experience.trim() : null)
    .input('Description', sql.NVarChar(sql.MAX), description ? description.trim() : null)
    .input('TeachingPreferences', sql.NVarChar(255), teachingPreferences ? teachingPreferences.trim() : null)
    .query(`
      UPDATE dbo.TutorOfferings
      SET
        Qualifications = @Qualifications,
        Experience = @Experience,
        Description = @Description,
        TeachingPreferences = @TeachingPreferences,
        UpdatedAt = SYSUTCDATETIME()
      OUTPUT INSERTED.*
      WHERE OfferingID = @OfferingID
    `);

  const row = updateRes.recordset[0];
  const subRes = await pool
    .request()
    .input('SubjectID', sql.Int, row.SubjectID)
    .query('SELECT SubjectName FROM dbo.Subjects WHERE SubjectID = @SubjectID');

  return {
    offeringId: row.OfferingID,
    subjectId: row.SubjectID,
    subjectName: subRes.recordset[0]?.SubjectName || '',
    qualifications: row.Qualifications,
    experience: row.Experience,
    description: row.Description,
    teachingPreferences: row.TeachingPreferences,
    createdAt: row.CreatedAt,
    updatedAt: row.UpdatedAt
  };
}

async function deleteOffering(tutorId, offeringId) {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);

  await transaction.begin();
  try {
    const existingRes = await new sql.Request(transaction)
      .input('OfferingID', sql.Int, offeringId)
      .query(`
        SELECT OfferingID, TutorID, SubjectID
        FROM dbo.TutorOfferings WITH (UPDLOCK, HOLDLOCK)
        WHERE OfferingID = @OfferingID
      `);

    const existing = existingRes.recordset[0];
    if (!existing) {
      throw new AppError('Tutor offering not found.', 404);
    }
    if (existing.TutorID !== tutorId) {
      throw new AppError('You are not authorized to delete this offering.', 403);
    }

    const activeBookingRes = await new sql.Request(transaction)
      .input('TutorID', sql.Int, tutorId)
      .input('SubjectID', sql.Int, existing.SubjectID)
      .query(`
        SELECT COUNT(*) AS ActiveCount
        FROM dbo.Bookings WITH (UPDLOCK, HOLDLOCK)
        WHERE TutorID = @TutorID
          AND SubjectID = @SubjectID
          AND Status IN (N'Pending', N'Accepted')
          AND BookingDate >= CAST(DATEADD(minute, 300, SYSUTCDATETIME()) AS DATE)
      `);

    if (activeBookingRes.recordset[0].ActiveCount > 0) {
      throw new AppError(
        'Cannot remove this teaching subject while you have pending or accepted upcoming bookings for it.',
        409
      );
    }

    await new sql.Request(transaction)
      .input('OfferingID', sql.Int, offeringId)
      .query('DELETE FROM dbo.TutorOfferings WHERE OfferingID = @OfferingID');

    await transaction.commit();
  } catch (err) {
    await transaction.rollback().catch(() => {});
    throw err;
  }
}

module.exports = {
  searchTutors,
  getTutorProfileById,
  getMyOfferings,
  createOffering,
  updateOffering,
  deleteOffering
};
