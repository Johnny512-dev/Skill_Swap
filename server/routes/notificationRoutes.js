const express = require('express');
const { param } = require('express-validator');
const dashboardController = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/', dashboardController.getNotifications);
router.patch('/read-all', dashboardController.markAllNotificationsRead);
router.patch(
  '/:id/read',
  [param('id').isInt({ min: 1 }).withMessage('Invalid notification ID.')],
  handleValidation,
  dashboardController.markNotificationRead
);

module.exports = router;
