const jwt = require('jsonwebtoken');
const { isRevoked } = require('../services/sessionSecurity');
const { getPool, sql } = require('../config/db');
const { AppError, asyncHandler } = require('./errorMiddleware');

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }
  return secret;
}

/**
 * Authenticates requests using a Bearer JWT token and verifies that the
 * referenced account still exists and remains Active in SQL Server.
 */
const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError('Authentication token is missing.', 401);
  }

  const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
  if (isRevoked(token)) throw new AppError('Session revoked. Please log in.', 401);
  req.authToken = token; req.authExpiry = decoded.exp;
  const pool = await getPool();
  const result = await pool
    .request()
    .input('UserID', sql.Int, decoded.userId)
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

  const user = result.recordset[0];
  if (!user) {
    throw new AppError('Account no longer exists.', 401);
  }

  if (user.AccountStatus !== 'Active') {
    throw new AppError('Your account is currently deactivated. Please contact an administrator.', 403);
  }

  req.user = {
    userId: user.UserID,
    fullName: user.FullName,
    email: user.Email,
    registrationNumber: user.RegistrationNumber,
    role: user.Role,
    bio: user.Bio,
    department: user.Department,
    profileImage: user.ProfileImage,
    accountStatus: user.AccountStatus,
    createdAt: user.CreatedAt,
    updatedAt: user.UpdatedAt
  };

  next();
});

/**
 * Role-based authorization middleware.
 */
function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403));
    }
    return next();
  };
}

module.exports = {
  authenticate,
  requireRole,
  getJwtSecret
};
