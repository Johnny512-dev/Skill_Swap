const express = require('express');
const { body, param } = require('express-validator');
const availabilityController = require('../controllers/availabilityController');
const { authenticate, requireRole } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');

const router = express.Router();

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

router.get(
  '/:tutorId',
  [param('tutorId').isInt({ min: 1 }).withMessage('Invalid tutor ID.')],
  handleValidation,
  availabilityController.getAvailabilityByTutor
);

router.post(
  '/',
  authenticate,
  requireRole('Student'),
  [
    body('dayOfWeek')
      .isInt({ min: 0, max: 6 })
      .withMessage('Day of week must be between 0 (Sunday) and 6 (Saturday).'),
    body('startTime')
      .matches(TIME_REGEX)
      .withMessage('Start time must be in HH:MM (24-hour) format.'),
    body('endTime')
      .matches(TIME_REGEX)
      .withMessage('End time must be in HH:MM (24-hour) format.')
  ],
  handleValidation,
  availabilityController.createAvailability
);

router.put(
  '/:id',
  authenticate,
  requireRole('Student'),
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid availability ID.'),
    body('dayOfWeek')
      .isInt({ min: 0, max: 6 })
      .withMessage('Day of week must be between 0 (Sunday) and 6 (Saturday).'),
    body('startTime')
      .matches(TIME_REGEX)
      .withMessage('Start time must be in HH:MM (24-hour) format.'),
    body('endTime')
      .matches(TIME_REGEX)
      .withMessage('End time must be in HH:MM (24-hour) format.')
  ],
  handleValidation,
  availabilityController.updateAvailability
);

router.delete(
  '/:id',
  authenticate,
  requireRole('Student'),
  [param('id').isInt({ min: 1 }).withMessage('Invalid availability ID.')],
  handleValidation,
  availabilityController.deleteAvailability
);

module.exports = router;
