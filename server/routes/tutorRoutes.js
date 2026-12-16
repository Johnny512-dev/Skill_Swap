const express = require('express');
const { body, param, query } = require('express-validator');
const tutorController = require('../controllers/tutorController');
const { authenticate, requireRole } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', tutorController.getTutors);

// Keep specific authenticated routes before /:id parameter route
router.get('/my/offerings', authenticate, requireRole('Student'), tutorController.getMyOfferings);

router.post(
  '/offerings',
  authenticate,
  requireRole('Student'),
  [
    body('subjectId').isInt({ min: 1 }).withMessage('Please select a valid subject.'),
    body('qualifications')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 255 })
      .withMessage('Qualifications cannot exceed 255 characters.'),
    body('experience')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 255 })
      .withMessage('Experience cannot exceed 255 characters.'),
    body('description')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 2000 })
      .withMessage('Description cannot exceed 2000 characters.'),
    body('teachingPreferences')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 255 })
      .withMessage('Teaching preferences cannot exceed 255 characters.')
  ],
  handleValidation,
  tutorController.createOffering
);

router.put(
  '/offerings/:id',
  authenticate,
  requireRole('Student'),
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid offering ID.'),
    body('qualifications')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 255 })
      .withMessage('Qualifications cannot exceed 255 characters.'),
    body('experience')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 255 })
      .withMessage('Experience cannot exceed 255 characters.'),
    body('description')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 2000 })
      .withMessage('Description cannot exceed 2000 characters.'),
    body('teachingPreferences')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 255 })
      .withMessage('Teaching preferences cannot exceed 255 characters.')
  ],
  handleValidation,
  tutorController.updateOffering
);

router.delete(
  '/offerings/:id',
  authenticate,
  requireRole('Student'),
  [param('id').isInt({ min: 1 }).withMessage('Invalid offering ID.')],
  handleValidation,
  tutorController.deleteOffering
);

router.get(
  '/:id',
  [param('id').isInt({ min: 1 }).withMessage('Invalid tutor ID.')],
  handleValidation,
  tutorController.getTutorById
);

module.exports = router;
