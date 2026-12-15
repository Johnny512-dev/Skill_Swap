const express = require('express');
const { body, param } = require('express-validator');
const subjectController = require('../controllers/subjectController');
const { authenticate, requireRole } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', subjectController.getSubjects);

router.post(
  '/',
  authenticate,
  requireRole('Admin'),
  [
    body('subjectName')
      .trim()
      .isLength({ min: 2, max: 150 })
      .withMessage('Subject name must be between 2 and 150 characters.'),
    body('description')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 2000 })
      .withMessage('Description cannot exceed 2000 characters.')
  ],
  handleValidation,
  subjectController.createSubject
);

router.put(
  '/:id',
  authenticate,
  requireRole('Admin'),
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid subject ID.'),
    body('subjectName')
      .trim()
      .isLength({ min: 2, max: 150 })
      .withMessage('Subject name must be between 2 and 150 characters.'),
    body('description')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 2000 })
      .withMessage('Description cannot exceed 2000 characters.')
  ],
  handleValidation,
  subjectController.updateSubject
);

router.delete(
  '/:id',
  authenticate,
  requireRole('Admin'),
  [param('id').isInt({ min: 1 }).withMessage('Invalid subject ID.')],
  handleValidation,
  subjectController.deleteSubject
);

module.exports = router;
