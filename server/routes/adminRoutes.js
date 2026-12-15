const express = require('express');
const { body, param } = require('express-validator');
const adminController = require('../controllers/adminController');
const { authenticate, requireRole } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(authenticate, requireRole('Admin'));

router.get('/dashboard', adminController.getAdminDashboard);
router.get('/users', adminController.getUsers);

router.patch(
  '/users/:id/status',
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid user ID.'),
    body('accountStatus')
      .isIn(['Active', 'Inactive'])
      .withMessage('Account status must be either Active or Inactive.')
  ],
  handleValidation,
  adminController.updateUserStatus
);

router.get('/tutors', adminController.getTutorOfferings);
router.get('/bookings', adminController.getBookings);
router.get('/reviews', adminController.getReviews);

router.delete(
  '/reviews/:id',
  [param('id').isInt({ min: 1 }).withMessage('Invalid review ID.')],
  handleValidation,
  adminController.deleteReview
);

module.exports = router;
