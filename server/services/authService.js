const {validBcryptPassword}=require('./inputSafety');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { getPool, sql } = require('../config/db');
const { AppError } = require('../middleware/errorMiddleware');
const { getJwtSecret } = require('../middleware/authMiddleware');

const SALT_ROUNDS = 10;

function mapUserRow(row) {
  if (!row) return null;
  return {
    userId: row.UserID,
    fullName: row.FullName,
    email: row.Email,
    registrationNumber: row.RegistrationNumber,
    role: row.Role,
    bio: row.Bio,
    department: row.Department,
    profileImage: row.ProfileImage,
    accountStatus: row.AccountStatus,
    createdAt: row.CreatedAt
  };
}

function signToken(user, rememberMe = false) {
  const expiresIn = rememberMe
    ? (process.env.JWT_REMEMBER_EXPIRES_IN || '7d')
    : (process.env.JWT_EXPIRES_IN || '24h');

  return jwt.sign(
    {
      userId: user.userId,
      role: user.role,
      email: user.email
    },
    getJwtSecret(),
    { expiresIn, jwtid: require('node:crypto').randomUUID() }
  );
}

async function registerStudent({ fullName, email, registrationNumber, password, department }) {
  if(!validBcryptPassword(password))throw new AppError('Invalid password length.',400);
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const pool = await getPool();

  const result = await pool
    .request()
    .input('FullName', sql.NVarChar(150), fullName)
    .input('Email', sql.NVarChar(255), email)
    .input('RegistrationNumber', sql.NVarChar(50), registrationNumber)
    .input('PasswordHash', sql.NVarChar(255), passwordHash)
    .input('Department', sql.NVarChar(150), department || null)
    .execute('dbo.sp_RegisterStudent');

  const user = mapUserRow(result.recordset[0]);
  const token = signToken(user, false);

  return { token, user };
}

async function loginUser({ email, password, rememberMe = false }) {
  const pool = await getPool();
  const normalizedEmail = email.trim().toLowerCase();

  const result = await pool
    .request()
    .input('Email', sql.NVarChar(255), normalizedEmail)
    .query(`
      SELECT
        UserID,
        FullName,
        Email,
        RegistrationNumber,
        PasswordHash,
        Role,
        Bio,
        Department,
        ProfileImage,
        AccountStatus,
        CreatedAt
      FROM dbo.Users
      WHERE LOWER(Email) = @Email
    `);

  const row = result.recordset[0];
  if (!row) {
    throw new AppError('Invalid email address or password.', 401);
  }

  const passwordValid = await bcrypt.compare(password, row.PasswordHash);
  if (!passwordValid) {
    throw new AppError('Invalid email address or password.', 401);
  }

  if (row.AccountStatus !== 'Active') {
    throw new AppError('Your account has been deactivated. Please contact an administrator.', 403);
  }

  const user = mapUserRow(row);
  const token = signToken(user, Boolean(rememberMe));

  return { token, user };
}

module.exports = {
  registerStudent,
  loginUser,
  mapUserRow
};
