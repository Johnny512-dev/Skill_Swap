const { getPool, sql } = require('../config/db');
const { AppError } = require('../middleware/errorMiddleware');
const { formatSqlDate } = require('./bookingService');

async function createReview(learnerId, { bookingId, rating, comment }) {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    const bookingRes = await new sql.Request(transaction)
      .input('BookingID', sql.Int, bookingId)
      .query(`
        SELECT
          b.BookingID,
          b.LearnerID,
          b.TutorID,
          b.Status,
          l.FullName AS LearnerName,
          s.SubjectName
        FROM dbo.Bookings b WITH (UPDLOCK, HOLDLOCK)
        INNER JOIN dbo.Users l ON b.LearnerID = l.UserID
        INNER JOIN dbo.Subjects s ON b.SubjectID = s.SubjectID
        WHERE b.BookingID = @BookingID
      `);

    const booking = bookingRes.recordset[0];
    if (!booking) {
      throw new AppError('Booking not found.', 404);
    }
    if (booking.LearnerID !== learnerId) {
      throw new AppError('Only the learner who booked this session can submit a review.', 403);
    }
    if (booking.Status !== 'Completed') {
      throw new AppError('Reviews can only be submitted after a session is completed.', 400);
    }

    const existingRes = await new sql.Request(transaction)
      .input('BookingID', sql.Int, bookingId)
      .query('SELECT ReviewID FROM dbo.Reviews WITH (UPDLOCK, HOLDLOCK) WHERE BookingID = @BookingID');

    if (existingRes.recordset.length > 0) {
      throw new AppError('You have already submitted a review for this booking.', 409);
    }

    const insertRes = await new sql.Request(transaction)
      .input('BookingID', sql.Int, bookingId)
      .input('LearnerID', sql.Int, learnerId)
      .input('TutorID', sql.Int, booking.TutorID)
      .input('Rating', sql.Int, rating)
      .input('Comment', sql.NVarChar(sql.MAX), comment ? comment.trim() : null)
      .query(`
        INSERT INTO dbo.Reviews (BookingID, LearnerID, TutorID, Rating, Comment)
        VALUES (@BookingID, @LearnerID, @TutorID, @Rating, @Comment);

        SELECT * FROM dbo.Reviews WHERE ReviewID = SCOPE_IDENTITY();
      `);

    await new sql.Request(transaction)
      .input('UserID', sql.Int, booking.TutorID)
      .input('Title', sql.NVarChar(200), `New ${rating}-Star Review`)
      .input(
        'Message',
        sql.NVarChar(sql.MAX),
        `${booking.LearnerName} left a ${rating}/5 rating for your ${booking.SubjectName} tutoring session.`
      )
      .query(`
        INSERT INTO dbo.Notifications (UserID, Title, Message)
        VALUES (@UserID, @Title, @Message)
      `);

    await transaction.commit();

    const row = insertRes.recordset[0];
    return {
      reviewId: row.ReviewID,
      bookingId: row.BookingID,
      learnerId: row.LearnerID,
      tutorId: row.TutorID,
      rating: row.Rating,
      comment: row.Comment,
      createdAt: row.CreatedAt
    };
  } catch (err) {
    await transaction.rollback().catch(() => {});
    throw err;
  }
}

async function getTutorReviews(tutorId) {
  const pool = await getPool();

  const [summaryRes, distRes, listRes] = await Promise.all([
    pool
      .request()
      .input('TutorID', sql.Int, tutorId)
      .query(`
        SELECT AverageRating, ReviewCount
        FROM dbo.vw_TutorRatings
        WHERE TutorID = @TutorID
      `),
    pool
      .request()
      .input('TutorID', sql.Int, tutorId)
      .query(`
        SELECT Rating, COUNT(*) AS Count
        FROM dbo.Reviews
        WHERE TutorID = @TutorID
        GROUP BY Rating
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

  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const row of distRes.recordset) {
    distribution[row.Rating] = row.Count;
  }

  return {
    averageRating: Number(summaryRes.recordset[0]?.AverageRating || 0),
    reviewCount: Number(summaryRes.recordset[0]?.ReviewCount || 0),
    distribution,
    reviews: listRes.recordset.map((r) => ({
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

async function getMyReviewsOverview(userId) {
  const pool = await getPool();

  const [receivedRes, givenRes, pendingRes] = await Promise.all([
    pool
      .request()
      .input('UserID', sql.Int, userId)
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
          s.SubjectName,
          b.BookingDate
        FROM dbo.Reviews r
        INNER JOIN dbo.Users l ON r.LearnerID = l.UserID
        INNER JOIN dbo.Bookings b ON r.BookingID = b.BookingID
        INNER JOIN dbo.Subjects s ON b.SubjectID = s.SubjectID
        WHERE r.TutorID = @UserID
        ORDER BY r.CreatedAt DESC
      `),
    pool
      .request()
      .input('UserID', sql.Int, userId)
      .query(`
        SELECT
          r.ReviewID,
          r.BookingID,
          r.TutorID,
          r.Rating,
          r.Comment,
          r.CreatedAt,
          t.FullName AS TutorName,
          t.Department AS TutorDepartment,
          t.ProfileImage AS TutorProfileImage,
          s.SubjectName,
          b.BookingDate
        FROM dbo.Reviews r
        INNER JOIN dbo.Users t ON r.TutorID = t.UserID
        INNER JOIN dbo.Bookings b ON r.BookingID = b.BookingID
        INNER JOIN dbo.Subjects s ON b.SubjectID = s.SubjectID
        WHERE r.LearnerID = @UserID
        ORDER BY r.CreatedAt DESC
      `),
    pool
      .request()
      .input('UserID', sql.Int, userId)
      .query(`
        SELECT
          BookingID,
          TutorID,
          TutorName,
          TutorDepartment,
          TutorProfileImage,
          SubjectID,
          SubjectName,
          BookingDate,
          StartTime,
          EndTime
        FROM dbo.vw_BookingDetails
        WHERE LearnerID = @UserID
          AND Status = N'Completed'
          AND ReviewID IS NULL
        ORDER BY BookingDate DESC
      `)
  ]);

  return {
    received: receivedRes.recordset.map((r) => ({
      reviewId: r.ReviewID,
      bookingId: r.BookingID,
      rating: r.Rating,
      comment: r.Comment,
      createdAt: r.CreatedAt,
      learnerName: r.LearnerName,
      learnerDepartment: r.LearnerDepartment,
      learnerProfileImage: r.LearnerProfileImage,
      subjectName: r.SubjectName,
      bookingDate: formatSqlDate(r.BookingDate)
    })),
    given: givenRes.recordset.map((r) => ({
      reviewId: r.ReviewID,
      bookingId: r.BookingID,
      tutorId: r.TutorID,
      rating: r.Rating,
      comment: r.Comment,
      createdAt: r.CreatedAt,
      tutorName: r.TutorName,
      tutorDepartment: r.TutorDepartment,
      tutorProfileImage: r.TutorProfileImage,
      subjectName: r.SubjectName,
      bookingDate: formatSqlDate(r.BookingDate)
    })),
    pendingToReview: pendingRes.recordset.map((b) => ({
      bookingId: b.BookingID,
      tutorId: b.TutorID,
      tutorName: b.TutorName,
      tutorDepartment: b.TutorDepartment,
      tutorProfileImage: b.TutorProfileImage,
      subjectId: b.SubjectID,
      subjectName: b.SubjectName,
      bookingDate: formatSqlDate(b.BookingDate),
      startTime: b.StartTime,
      endTime: b.EndTime
    }))
  };
}

module.exports = {
  createReview,
  getTutorReviews,
  getMyReviewsOverview
};
