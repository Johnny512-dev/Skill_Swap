const { asyncHandler } = require('../middleware/errorMiddleware');
const adminService = require('../services/adminService');

const getAdminDashboard = asyncHandler(async (_req, res) => {
  const data = await adminService.getAdminDashboard();
  res.status(200).json({
    success: true,
    ...data
  });
});

const getUsers = asyncHandler(async (req, res) => {
  const { search, role, status, page, pageSize } = req.query;
  const data = await adminService.listUsers({ search, role, status, page, pageSize });
  res.status(200).json({
    success: true,
    ...data
  });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const targetUserId = Number(req.params.id);
  const { accountStatus } = req.body;
  const user = await adminService.updateUserStatus(req.user.userId, targetUserId, accountStatus);
  res.status(200).json({
    success: true,
    message: `Account status updated to ${user.accountStatus}.`,
    user
  });
});

const getTutorOfferings = asyncHandler(async (req, res) => {
  const { search, subjectId, page, pageSize } = req.query;
  const data = await adminService.listTutorOfferings({ search, subjectId, page, pageSize });
  res.status(200).json({
    success: true,
    ...data
  });
});

const getBookings = asyncHandler(async (req, res) => {
  const { search, status, page, pageSize } = req.query;
  const data = await adminService.listBookings({ search, status, page, pageSize });
  res.status(200).json({
    success: true,
    ...data
  });
});

const getReviews = asyncHandler(async (req, res) => {
  const { search, rating, page, pageSize } = req.query;
  const data = await adminService.listReviews({ search, rating, page, pageSize });
  res.status(200).json({
    success: true,
    ...data
  });
});

const deleteReview = asyncHandler(async (req, res) => {
  const reviewId = Number(req.params.id);
  await adminService.deleteReview(reviewId);
  res.status(200).json({
    success: true,
    message: 'Review removed successfully.'
  });
});

module.exports = {
  getAdminDashboard,
  getUsers,
  updateUserStatus,
  getTutorOfferings,
  getBookings,
  getReviews,
  deleteReview
};
