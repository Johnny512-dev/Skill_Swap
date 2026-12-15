const { getPool, sql } = require('../config/db');
const { AppError } = require('../middleware/errorMiddleware');

async function listSubjects() {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT
      s.SubjectID,
      s.SubjectName,
      s.Description,
      s.CreatedAt,
      COUNT(DISTINCT CASE WHEN u.AccountStatus = N'Active' THEN o.TutorID END) AS TutorCount,
      COUNT(DISTINCT b.BookingID) AS BookingCount
    FROM dbo.Subjects s
    LEFT JOIN dbo.TutorOfferings o ON s.SubjectID = o.SubjectID
    LEFT JOIN dbo.Users u ON o.TutorID = u.UserID
    LEFT JOIN dbo.Bookings b ON s.SubjectID = b.SubjectID
    GROUP BY s.SubjectID, s.SubjectName, s.Description, s.CreatedAt
    ORDER BY s.SubjectName ASC
  `);

  return result.recordset.map((row) => ({
    subjectId: row.SubjectID,
    subjectName: row.SubjectName,
    description: row.Description,
    createdAt: row.CreatedAt,
    tutorCount: row.TutorCount,
    bookingCount: row.BookingCount
  }));
}

async function createSubject({ subjectName, description }) {
  const pool = await getPool();
  const trimmedName = subjectName.trim();

  const existing = await pool
    .request()
    .input('SubjectName', sql.NVarChar(150), trimmedName)
    .query('SELECT SubjectID FROM dbo.Subjects WHERE LOWER(SubjectName) = LOWER(@SubjectName)');

  if (existing.recordset.length > 0) {
    throw new AppError('A subject with this name already exists.', 409);
  }

  const result = await pool
    .request()
    .input('SubjectName', sql.NVarChar(150), trimmedName)
    .input('Description', sql.NVarChar(sql.MAX), description ? description.trim() : null)
    .query(`
      INSERT INTO dbo.Subjects (SubjectName, Description)
      OUTPUT INSERTED.SubjectID, INSERTED.SubjectName, INSERTED.Description, INSERTED.CreatedAt
      VALUES (@SubjectName, @Description)
    `);

  const row = result.recordset[0];
  return {
    subjectId: row.SubjectID,
    subjectName: row.SubjectName,
    description: row.Description,
    createdAt: row.CreatedAt,
    tutorCount: 0,
    bookingCount: 0
  };
}

async function updateSubject(subjectId, { subjectName, description }) {
  const pool = await getPool();
  const trimmedName = subjectName.trim();

  const duplicate = await pool
    .request()
    .input('SubjectID', sql.Int, subjectId)
    .input('SubjectName', sql.NVarChar(150), trimmedName)
    .query(`
      SELECT SubjectID FROM dbo.Subjects
      WHERE LOWER(SubjectName) = LOWER(@SubjectName) AND SubjectID <> @SubjectID
    `);

  if (duplicate.recordset.length > 0) {
    throw new AppError('Another subject already uses this name.', 409);
  }

  const result = await pool
    .request()
    .input('SubjectID', sql.Int, subjectId)
    .input('SubjectName', sql.NVarChar(150), trimmedName)
    .input('Description', sql.NVarChar(sql.MAX), description ? description.trim() : null)
    .query(`
      UPDATE dbo.Subjects
      SET SubjectName = @SubjectName, Description = @Description
      OUTPUT INSERTED.SubjectID, INSERTED.SubjectName, INSERTED.Description, INSERTED.CreatedAt
      WHERE SubjectID = @SubjectID
    `);

  if (!result.recordset[0]) {
    throw new AppError('Subject not found.', 404);
  }

  const row = result.recordset[0];
  return {
    subjectId: row.SubjectID,
    subjectName: row.SubjectName,
    description: row.Description,
    createdAt: row.CreatedAt
  };
}

async function deleteSubject(subjectId) {
  const pool = await getPool();

  const check = await pool
    .request()
    .input('SubjectID', sql.Int, subjectId)
    .query(`
      SELECT
        (SELECT COUNT(*) FROM dbo.Subjects WHERE SubjectID = @SubjectID) AS ExistsCount,
        (SELECT COUNT(*) FROM dbo.TutorOfferings WHERE SubjectID = @SubjectID) AS OfferingCount,
        (SELECT COUNT(*) FROM dbo.Bookings WHERE SubjectID = @SubjectID) AS BookingCount
    `);

  const stats = check.recordset[0];
  if (stats.ExistsCount === 0) {
    throw new AppError('Subject not found.', 404);
  }

  if (stats.OfferingCount > 0 || stats.BookingCount > 0) {
    throw new AppError(
      'Cannot delete this subject because it is referenced by existing tutor offerings or session bookings.',
      409
    );
  }

  await pool
    .request()
    .input('SubjectID', sql.Int, subjectId)
    .query('DELETE FROM dbo.Subjects WHERE SubjectID = @SubjectID');
}

module.exports = {
  listSubjects,
  createSubject,
  updateSubject,
  deleteSubject
};
