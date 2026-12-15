const { asyncHandler } = require('../middleware/errorMiddleware');
const dashboardService = require('../services/dashboardService');

const getPublicOverview = asyncHandler(async (_req, res) => {
  const data = await dashboardService.getPublicOverview();
  res.status(200).json({
    success: true,
    ...data
  });
});

const getStudentDashboard = asyncHandler(async (req, res) => {
  const data = await dashboardService.getStudentDashboard(req.user.userId);
  res.status(200).json({
    success: true,
    ...data
  });
});

const getNotifications = asyncHandler(async (req, res) => {
  const data = await dashboardService.getNotifications(req.user.userId);
  res.status(200).json({
    success: true,
    ...data
  });
});

const markNotificationRead = asyncHandler(async (req, res) => {
  const notificationId = Number(req.params.id);
  await dashboardService.markNotificationRead(req.user.userId, notificationId);
  res.status(200).json({
    success: true,
    message: 'Notification marked as read.'
  });
});

const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await dashboardService.markAllNotificationsRead(req.user.userId);
  res.status(200).json({
    success: true,
    message: 'All notifications marked as read.'
  });
});

module.exports = {
  getPublicOverview,
  getStudentDashboard,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead
};
