const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { authenticate, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/public', dashboardController.getPublicOverview);
router.get('/student', authenticate, requireRole('Student'), dashboardController.getStudentDashboard);

module.exports = router;
