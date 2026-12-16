const { matchesImageSignature, validBcryptPassword } = require('./inputSafety');
const { randomUUID } = require('node:crypto');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const { getPool, sql } = require('../config/db');
const { AppError } = require('../middleware/errorMiddleware');
const { mapUserRow } = require('./authService');

const SALT_ROUNDS = 10;
const UPLOADS_DIR = path.resolve(__dirname, '../uploads');

async function getProfileWithOfferings(userId) {
  const pool = await getPool();

  const userRes = await pool
    .request()
    .input('UserID', sql.Int, userId)
    .query(`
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
        CreatedAt,
        UpdatedAt
      FROM dbo.Users
      WHERE UserID = @UserID
    `);

  const userRow = userRes.recordset[0];
  if (!userRow) {
    throw new AppError('User not found.', 404);
  }

  const offeringsRes = await pool
    .request()
    .input('TutorID', sql.Int, userId)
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
      ORDER BY s.SubjectName ASC
    `);

  return {
    ...mapUserRow(userRow),
    updatedAt: userRow.UpdatedAt,
    offerings: offeringsRes.recordset.map((o) => ({
      offeringId: o.OfferingID,
      subjectId: o.SubjectID,
      subjectName: o.SubjectName,
      qualifications: o.Qualifications,
      experience: o.Experience,
      description: o.Description,
      teachingPreferences: o.TeachingPreferences,
      createdAt: o.CreatedAt,
      updatedAt: o.UpdatedAt
    }))
  };
}

async function updateProfile(userId, { fullName, bio, department, profileImage }) {
  const pool = await getPool();

  const cleanName = fullName.trim();
  const cleanBio = bio !== undefined && bio !== null ? bio.trim() : null;
  const cleanDepartment = department !== undefined && department !== null ? department.trim() : null;
  const cleanImage = profileImage !== undefined && profileImage !== null ? profileImage.trim() : null;

  // Update only permitted profile fields; Role and AccountStatus cannot be modified by self
  const result = await pool
    .request()
    .input('UserID', sql.Int, userId)
    .input('FullName', sql.NVarChar(150), cleanName)
    .input('Bio', sql.NVarChar(sql.MAX), cleanBio || null)
    .input('Department', sql.NVarChar(150), cleanDepartment || null)
    .input('ProfileImage', sql.NVarChar(500), cleanImage || null)
    .query(`
      UPDATE dbo.Users
      SET
        FullName = @FullName,
        Bio = @Bio,
        Department = @Department,
        ProfileImage = @ProfileImage,
        UpdatedAt = SYSUTCDATETIME()
      OUTPUT
        INSERTED.UserID,
        INSERTED.FullName,
        INSERTED.Email,
        INSERTED.RegistrationNumber,
        INSERTED.Role,
        INSERTED.Bio,
        INSERTED.Department,
        INSERTED.ProfileImage,
        INSERTED.AccountStatus,
        INSERTED.CreatedAt,
        INSERTED.UpdatedAt
      WHERE UserID = @UserID
    `);

  if (!result.recordset[0]) {
    throw new AppError('User not found.', 404);
  }

  return mapUserRow(result.recordset[0]);
}

async function saveUploadedAvatar(userId, dataUrl) {
  const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || '');
  if (!match) {
    throw new AppError('Invalid image format. Please upload a PNG, JPG, or WebP image.', 400);
  }

  const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (!matchesImageSignature(buffer, ext)) throw new AppError('Image contents do not match the declared image type.', 400);
  const maxBytes = 1.5 * 1024 * 1024; // 1.5 MB limit
  if (buffer.length > maxBytes) {
    throw new AppError('Image size must be 1.5 MB or smaller.', 400);
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const filename = `avatar-${userId}-${randomUUID()}.${ext}`;
  const filepath = path.join(UPLOADS_DIR, filename);
  await fs.promises.writeFile(filepath, buffer, {flag: 'wx'});

  const publicPath = `/uploads/${filename}`;
  try {
  const pool = await getPool();
  await pool
    .request()
    .input('UserID', sql.Int, userId)
    .input('ProfileImage', sql.NVarChar(500), publicPath)
    .query(`
      UPDATE dbo.Users
      SET ProfileImage = @ProfileImage, UpdatedAt = SYSUTCDATETIME()
      WHERE UserID = @UserID
    `);

  } catch (err) { await fs.promises.unlink(filepath).catch(() => {}); throw err; }
  return publicPath;
}

async function changePassword(userId, { currentPassword, newPassword }) {
  if (!validBcryptPassword(newPassword)) throw new AppError('Invalid new password length.', 400);
  const pool = await getPool();

  const res = await pool
    .request()
    .input('UserID', sql.Int, userId)
    .query('SELECT PasswordHash FROM dbo.Users WHERE UserID = @UserID');

  const row = res.recordset[0];
  if (!row) {
    throw new AppError('User not found.', 404);
  }

  const matches = await bcrypt.compare(currentPassword, row.PasswordHash);
  if (!matches) {
    throw new AppError('Current password is incorrect.', 400);
  }

  const isSame = await bcrypt.compare(newPassword, row.PasswordHash);
  if (isSame) {
    throw new AppError('New password must be different from your current password.', 400);
  }

  const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await pool
    .request()
    .input('UserID', sql.Int, userId)
    .input('PasswordHash', sql.NVarChar(255), newHash)
    .query(`
      UPDATE dbo.Users
      SET PasswordHash = @PasswordHash, UpdatedAt = SYSUTCDATETIME()
      WHERE UserID = @UserID
    `);
}

module.exports = {
  getProfileWithOfferings,
  updateProfile,
  saveUploadedAvatar,
  changePassword
};
