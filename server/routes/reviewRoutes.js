const express = require('express');
const { body, param } = require('express-validator');
const reviewController = require('../controllers/reviewController');
const { authenticate, requireRole } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get(
  '/tutor/:tutorId',
  [param('tutorId').isInt({ min: 1 }).withMessage('Invalid tutor ID.')],
  handleValidation,
  reviewController.getTutorReviews
);

router.get('/my', authenticate, requireRole('Student'), reviewController.getMyReviews);

router.post(
  '/',
  authenticate,
  requireRole('Student'),
  [
    body('bookingId').isInt({ min: 1 }).withMessage('Valid booking ID is required.'),
    body('rating')
      .isInt({ min: 1, max: 5 })
      .withMessage('Rating must be a whole number between 1 and 5.'),
    body('comment')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 1500 })
      .withMessage('Review comment cannot exceed 1500 characters.')
  ],
  handleValidation,
  reviewController.createReview
);

module.exports = router;
