const { getPool, sql } = require('../config/db');
const { AppError } = require('../middleware/errorMiddleware');

function timeToMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function formatSlot(row) {
  return {
    availabilityId: row.AvailabilityID,
    tutorId: row.TutorID,
    dayOfWeek: Number(row.DayOfWeek),
    startTime: row.StartTime,
    endTime: row.EndTime,
    createdAt: row.CreatedAt
  };
}

async function getTutorAvailability(tutorId) {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('TutorID', sql.Int, tutorId)
    .query(`
      SELECT
        AvailabilityID,
        TutorID,
        DayOfWeek,
        CONVERT(VARCHAR(5), StartTime, 108) AS StartTime,
        CONVERT(VARCHAR(5), EndTime, 108) AS EndTime,
        CreatedAt
      FROM dbo.Availability
      WHERE TutorID = @TutorID
      ORDER BY DayOfWeek ASC, StartTime ASC
    `);

  return result.recordset.map(formatSlot);
}

async function createSlot(tutorId, { dayOfWeek, startTime, endTime }) {
  if (timeToMinutes(startTime) >= timeToMinutes(endTime)) {
    throw new AppError('Start time must be earlier than end time.', 400);
  }

  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    const overlapRes = await new sql.Request(transaction)
      .input('TutorID', sql.Int, tutorId)
      .input('DayOfWeek', sql.TinyInt, dayOfWeek)
      .input('StartTime', sql.VarChar(8), startTime)
      .input('EndTime', sql.VarChar(8), endTime)
      .query(`
        SELECT AvailabilityID
        FROM dbo.Availability WITH (UPDLOCK, HOLDLOCK)
        WHERE TutorID = @TutorID
          AND DayOfWeek = @DayOfWeek
          AND StartTime < CAST(@EndTime AS TIME(0))
          AND EndTime > CAST(@StartTime AS TIME(0))
      `);

    if (overlapRes.recordset.length > 0) {
      throw new AppError('This slot overlaps with one of your existing availability slots on the same day.', 409);
    }

    const insertRes = await new sql.Request(transaction)
      .input('TutorID', sql.Int, tutorId)
      .input('DayOfWeek', sql.TinyInt, dayOfWeek)
      .input('StartTime', sql.VarChar(8), startTime)
      .input('EndTime', sql.VarChar(8), endTime)
      .query(`
        INSERT INTO dbo.Availability (TutorID, DayOfWeek, StartTime, EndTime)
        OUTPUT
          INSERTED.AvailabilityID,
          INSERTED.TutorID,
          INSERTED.DayOfWeek,
          CONVERT(VARCHAR(5), INSERTED.StartTime, 108) AS StartTime,
          CONVERT(VARCHAR(5), INSERTED.EndTime, 108) AS EndTime,
          INSERTED.CreatedAt
        VALUES (@TutorID, @DayOfWeek, CAST(@StartTime AS TIME(0)), CAST(@EndTime AS TIME(0)))
      `);

    await transaction.commit();
    return formatSlot(insertRes.recordset[0]);
  } catch (err) {
    await transaction.rollback().catch(() => {});
    throw err;
  }
}

async function updateSlot(tutorId, availabilityId, { dayOfWeek, startTime, endTime }) {
  if (timeToMinutes(startTime) >= timeToMinutes(endTime)) {
    throw new AppError('Start time must be earlier than end time.', 400);
  }

  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    const existingRes = await new sql.Request(transaction)
      .input('AvailabilityID', sql.Int, availabilityId)
      .query(`
        SELECT
          AvailabilityID,
          TutorID,
          DayOfWeek,
          CONVERT(VARCHAR(5), StartTime, 108) AS StartTime,
          CONVERT(VARCHAR(5), EndTime, 108) AS EndTime
        FROM dbo.Availability WITH (UPDLOCK, HOLDLOCK)
        WHERE AvailabilityID = @AvailabilityID
      `);

    const existing = existingRes.recordset[0];
    if (!existing) {
      throw new AppError('Availability slot not found.', 404);
    }
    if (existing.TutorID !== tutorId) {
      throw new AppError('You are not authorized to modify this availability slot.', 403);
    }

    const overlapRes = await new sql.Request(transaction)
      .input('TutorID', sql.Int, tutorId)
      .input('AvailabilityID', sql.Int, availabilityId)
      .input('DayOfWeek', sql.TinyInt, dayOfWeek)
      .input('StartTime', sql.VarChar(8), startTime)
      .input('EndTime', sql.VarChar(8), endTime)
      .query(`
        SELECT AvailabilityID
        FROM dbo.Availability WITH (UPDLOCK, HOLDLOCK)
        WHERE TutorID = @TutorID
          AND AvailabilityID <> @AvailabilityID
          AND DayOfWeek = @DayOfWeek
          AND StartTime < CAST(@EndTime AS TIME(0))
          AND EndTime > CAST(@StartTime AS TIME(0))
      `);

    if (overlapRes.recordset.length > 0) {
      throw new AppError('Updated time range overlaps with another availability slot on that weekday.', 409);
    }

    // Ensure any upcoming Accepted bookings on the original weekday remain covered
    const conflictRes = await new sql.Request(transaction)
      .input('TutorID', sql.Int, tutorId)
      .input('AvailabilityID', sql.Int, availabilityId)
      .input('OldDayOfWeek', sql.TinyInt, existing.DayOfWeek)
      .input('NewDayOfWeek', sql.TinyInt, dayOfWeek)
      .input('NewStartTime', sql.VarChar(8), startTime)
      .input('NewEndTime', sql.VarChar(8), endTime)
      .query(`
        SELECT TOP 1
          b.BookingID,
          CONVERT(VARCHAR(10), b.BookingDate, 120) AS BookingDate,
          CONVERT(VARCHAR(5), b.StartTime, 108) AS StartTime,
          CONVERT(VARCHAR(5), b.EndTime, 108) AS EndTime
        FROM dbo.Bookings b WITH (UPDLOCK, HOLDLOCK)
        WHERE b.TutorID = @TutorID
          AND b.Status = N'Accepted'
          AND b.BookingDate >= CAST(DATEADD(minute, 300, SYSUTCDATETIME()) AS DATE)
          AND ((DATEPART(WEEKDAY, b.BookingDate) + @@DATEFIRST - 1) % 7) = @OldDayOfWeek
          AND NOT (
            @NewDayOfWeek = @OldDayOfWeek
            AND CAST(@NewStartTime AS TIME(0)) <= b.StartTime
            AND CAST(@NewEndTime AS TIME(0)) >= b.EndTime
          )
          AND NOT EXISTS (
            SELECT 1
            FROM dbo.Availability a
            WHERE a.TutorID = @TutorID
              AND a.AvailabilityID <> @AvailabilityID
              AND a.DayOfWeek = @OldDayOfWeek
              AND a.StartTime <= b.StartTime
              AND a.EndTime >= b.EndTime
          )
      `);

    if (conflictRes.recordset.length > 0) {
      const c = conflictRes.recordset[0];
      throw new AppError(
        `Cannot modify this slot because you have an accepted booking on ${c.BookingDate} (${c.StartTime} - ${c.EndTime}). Resolve or cancel that booking first.`,
        409
      );
    }

    const updateRes = await new sql.Request(transaction)
      .input('AvailabilityID', sql.Int, availabilityId)
      .input('DayOfWeek', sql.TinyInt, dayOfWeek)
      .input('StartTime', sql.VarChar(8), startTime)
      .input('EndTime', sql.VarChar(8), endTime)
      .query(`
        UPDATE dbo.Availability
        SET
          DayOfWeek = @DayOfWeek,
          StartTime = CAST(@StartTime AS TIME(0)),
          EndTime = CAST(@EndTime AS TIME(0))
        OUTPUT
          INSERTED.AvailabilityID,
          INSERTED.TutorID,
          INSERTED.DayOfWeek,
          CONVERT(VARCHAR(5), INSERTED.StartTime, 108) AS StartTime,
          CONVERT(VARCHAR(5), INSERTED.EndTime, 108) AS EndTime,
          INSERTED.CreatedAt
        WHERE AvailabilityID = @AvailabilityID
      `);

    await transaction.commit();
    return formatSlot(updateRes.recordset[0]);
  } catch (err) {
    await transaction.rollback().catch(() => {});
    throw err;
  }
}

async function deleteSlot(tutorId, availabilityId) {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);
  await transaction.begin();

  try {
    const existingRes = await new sql.Request(transaction)
      .input('AvailabilityID', sql.Int, availabilityId)
      .query(`
        SELECT AvailabilityID, TutorID, DayOfWeek
        FROM dbo.Availability WITH (UPDLOCK, HOLDLOCK)
        WHERE AvailabilityID = @AvailabilityID
      `);

    const existing = existingRes.recordset[0];
    if (!existing) {
      throw new AppError('Availability slot not found.', 404);
    }
    if (existing.TutorID !== tutorId) {
      throw new AppError('You are not authorized to delete this availability slot.', 403);
    }

    const conflictRes = await new sql.Request(transaction)
      .input('TutorID', sql.Int, tutorId)
      .input('AvailabilityID', sql.Int, availabilityId)
      .input('SlotDayOfWeek', sql.TinyInt, existing.DayOfWeek)
      .query(`
        SELECT TOP 1
          b.BookingID,
          CONVERT(VARCHAR(10), b.BookingDate, 120) AS BookingDate,
          CONVERT(VARCHAR(5), b.StartTime, 108) AS StartTime,
          CONVERT(VARCHAR(5), b.EndTime, 108) AS EndTime
        FROM dbo.Bookings b WITH (UPDLOCK, HOLDLOCK)
        WHERE b.TutorID = @TutorID
          AND b.Status = N'Accepted'
          AND b.BookingDate >= CAST(DATEADD(minute, 300, SYSUTCDATETIME()) AS DATE)
          AND ((DATEPART(WEEKDAY, b.BookingDate) + @@DATEFIRST - 1) % 7) = @SlotDayOfWeek
          AND NOT EXISTS (
            SELECT 1
            FROM dbo.Availability a
            WHERE a.TutorID = @TutorID
              AND a.AvailabilityID <> @AvailabilityID
              AND a.DayOfWeek = @SlotDayOfWeek
              AND a.StartTime <= b.StartTime
              AND a.EndTime >= b.EndTime
          )
      `);

    if (conflictRes.recordset.length > 0) {
      const c = conflictRes.recordset[0];
      throw new AppError(
        `Cannot delete this availability slot because it conflicts with an accepted booking on ${c.BookingDate} (${c.StartTime} - ${c.EndTime}).`,
        409
      );
    }

    await new sql.Request(transaction)
      .input('AvailabilityID', sql.Int, availabilityId)
      .query('DELETE FROM dbo.Availability WHERE AvailabilityID = @AvailabilityID');

    await transaction.commit();
  } catch (err) {
    await transaction.rollback().catch(() => {});
    throw err;
  }
}

module.exports = {
  getTutorAvailability,
  createSlot,
  updateSlot,
  deleteSlot
};
