const { getPool, sql } = require('../config/db');
const { AppError } = require('../middleware/errorMiddleware');

function formatSqlDate(val) {
  if (!val) return null;
  if (typeof val === 'string') return val.slice(0, 10);
  if (val instanceof Date) {
    const y = val.getUTCFullYear();
    const m = String(val.getUTCMonth() + 1).padStart(2, '0');
    const d = String(val.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(val);
}

function mapBookingRow(row) {
  if (!row) return null;
  return {
    bookingId: row.BookingID,
    learnerId: row.LearnerID,
    learnerName: row.LearnerName,
    learnerDepartment: row.LearnerDepartment,
    learnerProfileImage: row.LearnerProfileImage,
    tutorId: row.TutorID,
    tutorName: row.TutorName,
    tutorDepartment: row.TutorDepartment,
    tutorProfileImage: row.TutorProfileImage,
    subjectId: row.SubjectID,
    subjectName: row.SubjectName,
    bookingDate: formatSqlDate(row.BookingDate),
    startTime: row.StartTime,
    endTime: row.EndTime,
    message: row.Message,
    status: row.Status,
    createdAt: row.CreatedAt,
    updatedAt: row.UpdatedAt,
    reviewId: row.ReviewID || null,
    reviewRating: row.ReviewRating || null,
    reviewComment: row.ReviewComment || null,
    reviewCreatedAt: row.ReviewCreatedAt || null
  };
}

async function createBooking(learnerId, { tutorId, subjectId, bookingDate, startTime, endTime, message }) {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('LearnerID', sql.Int, learnerId)
    .input('TutorID', sql.Int, tutorId)
    .input('SubjectID', sql.Int, subjectId)
    .input('BookingDate', sql.Date, bookingDate)
    .input('StartTimeStr', sql.VarChar(8), startTime)
    .input('EndTimeStr', sql.VarChar(8), endTime)
    .input('Message', sql.NVarChar(sql.MAX), message || null)
    .execute('dbo.sp_CreateBooking');

  return mapBookingRow(result.recordset[0]);
}

// Expired pending requests are cancelled lazily, without changing accepted session history.
async function expirePending(pool, userId) {
  await pool.request().input('UserID',sql.Int,userId).query(`
    UPDATE dbo.Bookings SET Status=N'Cancelled', UpdatedAt=SYSUTCDATETIME()
    WHERE Status=N'Pending' AND (LearnerID=@UserID OR TutorID=@UserID)
      AND (BookingDate < CAST(DATEADD(minute,300,SYSUTCDATETIME()) AS date)
        OR (BookingDate = CAST(DATEADD(minute,300,SYSUTCDATETIME()) AS date)
          AND StartTime <= CAST(DATEADD(minute,300,SYSUTCDATETIME()) AS time(0))))`);
}

async function getMyBookings(learnerId, status = null) {
  const pool = await getPool();
  await expirePending(pool, learnerId);
  const request = pool.request().input('LearnerID', sql.Int, learnerId);

  let query = `
    SELECT *
    FROM dbo.vw_BookingDetails
    WHERE LearnerID = @LearnerID
  `;

  if (status && status !== 'All') {
    request.input('Status', sql.NVarChar(20), status);
    query += ' AND Status = @Status';
  }

  query += ' ORDER BY BookingDate DESC, StartTime ASC, CreatedAt DESC';

  const result = await request.query(query);
  return result.recordset.map(mapBookingRow);
}

async function getIncomingBookings(tutorId, status = null) {
  const pool = await getPool();
  await expirePending(pool, tutorId);
  const request = pool.request().input('TutorID', sql.Int, tutorId);

  let query = `
    SELECT *
    FROM dbo.vw_BookingDetails
    WHERE TutorID = @TutorID
  `;

  if (status && status !== 'All') {
    request.input('Status', sql.NVarChar(20), status);
    query += ' AND Status = @Status';
  }

  query += ' ORDER BY CASE WHEN Status = N\'Pending\' THEN 0 WHEN Status = N\'Accepted\' THEN 1 ELSE 2 END, BookingDate ASC, StartTime ASC';

  const result = await request.query(query);
  return result.recordset.map(mapBookingRow);
}

async function acceptBooking(bookingId, tutorId) {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('BookingID', sql.Int, bookingId)
    .input('TutorID', sql.Int, tutorId)
    .execute('dbo.sp_AcceptBooking');

  return mapBookingRow(result.recordset[0]);
}

async function rejectBooking(bookingId, tutorId) {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    const existingRes = await new sql.Request(transaction)
      .input('BookingID', sql.Int, bookingId)
      .query(`
        SELECT
          b.BookingID,
          b.TutorID,
          b.LearnerID,
          b.Status,
          CONVERT(VARCHAR(10), b.BookingDate, 120) AS BookingDate,
          CONVERT(VARCHAR(5), b.StartTime, 108) AS StartTime,
          CONVERT(VARCHAR(5), b.EndTime, 108) AS EndTime,
          t.FullName AS TutorName,
          s.SubjectName
        FROM dbo.Bookings b WITH (UPDLOCK, HOLDLOCK)
        INNER JOIN dbo.Users t ON b.TutorID = t.UserID
        INNER JOIN dbo.Subjects s ON b.SubjectID = s.SubjectID
        WHERE b.BookingID = @BookingID
      `);

    const booking = existingRes.recordset[0];
    if (!booking) {
      throw new AppError('Booking not found.', 404);
    }
    if (booking.TutorID !== tutorId) {
      throw new AppError('Only the assigned tutor can reject this booking request.', 403);
    }
    if (booking.Status !== 'Pending') {
      throw new AppError('Only pending booking requests can be rejected.', 400);
    }

    await new sql.Request(transaction)
      .input('BookingID', sql.Int, bookingId)
      .query(`
        UPDATE dbo.Bookings
        SET Status = N'Rejected', UpdatedAt = SYSUTCDATETIME()
        WHERE BookingID = @BookingID
      `);

    await new sql.Request(transaction)
      .input('UserID', sql.Int, booking.LearnerID)
      .input('Title', sql.NVarChar(200), 'Booking Request Declined')
      .input(
        'Message',
        sql.NVarChar(sql.MAX),
        `${booking.TutorName} could not accept your ${booking.SubjectName} request on ${booking.BookingDate} (${booking.StartTime} - ${booking.EndTime}).`
      )
      .query(`
        INSERT INTO dbo.Notifications (UserID, Title, Message)
        VALUES (@UserID, @Title, @Message)
      `);

    const updatedRes = await new sql.Request(transaction)
      .input('BookingID', sql.Int, bookingId)
      .query('SELECT * FROM dbo.vw_BookingDetails WHERE BookingID = @BookingID');

    await transaction.commit();
    return mapBookingRow(updatedRes.recordset[0]);
  } catch (err) {
    await transaction.rollback().catch(() => {});
    throw err;
  }
}

async function cancelBooking(bookingId, actorUserId) {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    const existingRes = await new sql.Request(transaction)
      .input('BookingID', sql.Int, bookingId)
      .query(`
        SELECT
          b.BookingID,
          b.TutorID,
          b.LearnerID,
          b.Status,
          CONVERT(VARCHAR(10), b.BookingDate, 120) AS BookingDate,
          CONVERT(VARCHAR(5), b.StartTime, 108) AS StartTime,
          CONVERT(VARCHAR(5), b.EndTime, 108) AS EndTime,
          l.FullName AS LearnerName,
          t.FullName AS TutorName,
          s.SubjectName
        FROM dbo.Bookings b WITH (UPDLOCK, HOLDLOCK)
        INNER JOIN dbo.Users l ON b.LearnerID = l.UserID
        INNER JOIN dbo.Users t ON b.TutorID = t.UserID
        INNER JOIN dbo.Subjects s ON b.SubjectID = s.SubjectID
        WHERE b.BookingID = @BookingID
      `);

    const booking = existingRes.recordset[0];
    if (!booking) {
      throw new AppError('Booking not found.', 404);
    }

    const isLearner = booking.LearnerID === actorUserId;
    const isTutor = booking.TutorID === actorUserId;
    if (!isLearner && !isTutor) {
      throw new AppError('You are not authorized to cancel this booking.', 403);
    }

    if (!['Pending', 'Accepted'].includes(booking.Status)) {
      throw new AppError(`Cannot cancel a booking with status "${booking.Status}".`, 400);
    }

    if (booking.Status === 'Accepted' && Date.parse(`${booking.BookingDate}T${booking.EndTime}:00+05:00`) <= Date.now()) throw new AppError('Past accepted sessions cannot be cancelled.', 400);

    // Tutor can cancel an Accepted booking; Pending requests are accepted/rejected by tutors and cancelled by learners
    if (isTutor && booking.Status === 'Pending') {
      throw new AppError('Pending incoming requests should be declined using Reject.', 400);
    }

    await new sql.Request(transaction)
      .input('BookingID', sql.Int, bookingId)
      .query(`
        UPDATE dbo.Bookings
        SET Status = N'Cancelled', UpdatedAt = SYSUTCDATETIME()
        WHERE BookingID = @BookingID
      `);

    const notifyUserId = isLearner ? booking.TutorID : booking.LearnerID;
    const actorName = isLearner ? booking.LearnerName : booking.TutorName;

    await new sql.Request(transaction)
      .input('UserID', sql.Int, notifyUserId)
      .input('Title', sql.NVarChar(200), 'Booking Cancelled')
      .input(
        'Message',
        sql.NVarChar(sql.MAX),
        `${actorName} cancelled the ${booking.SubjectName} session scheduled for ${booking.BookingDate} (${booking.StartTime} - ${booking.EndTime}).`
      )
      .query(`
        INSERT INTO dbo.Notifications (UserID, Title, Message)
        VALUES (@UserID, @Title, @Message)
      `);

    const updatedRes = await new sql.Request(transaction)
      .input('BookingID', sql.Int, bookingId)
      .query('SELECT * FROM dbo.vw_BookingDetails WHERE BookingID = @BookingID');

    await transaction.commit();
    return mapBookingRow(updatedRes.recordset[0]);
  } catch (err) {
    await transaction.rollback().catch(() => {});
    throw err;
  }
}

async function completeBooking(bookingId, tutorId) {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('BookingID', sql.Int, bookingId)
    .input('TutorID', sql.Int, tutorId)
    .execute('dbo.sp_CompleteBooking');

  return mapBookingRow(result.recordset[0]);
}

module.exports = {
  createBooking,
  getMyBookings,
  getIncomingBookings,
  acceptBooking,
  rejectBooking,
  cancelBooking,
  completeBooking,
  formatSqlDate,
  mapBookingRow
};
