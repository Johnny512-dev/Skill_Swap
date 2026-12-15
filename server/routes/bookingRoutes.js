const express = require('express');
const { body, param } = require('express-validator');
const bookingController = require('../controllers/bookingController');
const { authenticate, requireRole } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');

const router = express.Router();

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

router.use(authenticate, requireRole('Student'));

router.post(
  '/',
  [
    body('tutorId').isInt({ min: 1 }).withMessage('Please select a valid tutor.'),
    body('subjectId').isInt({ min: 1 }).withMessage('Please select a valid subject.'),
    body('bookingDate')
      .matches(DATE_REGEX)
      .withMessage('Booking date must be in YYYY-MM-DD format.'),
    body('startTime')
      .matches(TIME_REGEX)
      .withMessage('Start time must be in HH:MM format.'),
    body('endTime')
      .matches(TIME_REGEX)
      .withMessage('End time must be in HH:MM format.'),
    body('message')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 1000 })
      .withMessage('Session message cannot exceed 1000 characters.')
  ],
  handleValidation,
  bookingController.createBooking
);

router.get('/my', bookingController.getMyBookings);
router.get('/incoming', bookingController.getIncomingBookings);

router.patch(
  '/:id/accept',
  [param('id').isInt({ min: 1 }).withMessage('Invalid booking ID.')],
  handleValidation,
  bookingController.acceptBooking
);

router.patch(
  '/:id/reject',
  [param('id').isInt({ min: 1 }).withMessage('Invalid booking ID.')],
  handleValidation,
  bookingController.rejectBooking
);

router.patch(
  '/:id/cancel',
  [param('id').isInt({ min: 1 }).withMessage('Invalid booking ID.')],
  handleValidation,
  bookingController.cancelBooking
);

router.patch(
  '/:id/complete',
  [param('id').isInt({ min: 1 }).withMessage('Invalid booking ID.')],
  handleValidation,
  bookingController.completeBooking
);

module.exports = router;
