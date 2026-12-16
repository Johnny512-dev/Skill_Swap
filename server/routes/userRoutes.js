const { validBcryptPassword } = require('../services/inputSafety');
const express = require('express');
const { body } = require('express-validator');
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(authenticate);

router.get('/profile', userController.getProfile);

router.put(
  '/profile',
  [
    body('fullName')
      .trim()
      .isLength({ min: 2, max: 150 })
      .withMessage('Full name must be between 2 and 150 characters.'),
    body('department')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 150 })
      .withMessage('Department cannot exceed 150 characters.'),
    body('bio')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 2000 })
      .withMessage('Bio cannot exceed 2000 characters.'),
    body('profileImage')
      .optional({ nullable: true })
      .trim()
      .isLength({ max: 500 })
      .withMessage('Profile image path or URL cannot exceed 500 characters.')
  ],
  handleValidation,
  userController.updateProfile
);

router.post(
  '/avatar',
  [body('imageData').notEmpty().withMessage('Image data is required.')],
  handleValidation,
  userController.uploadAvatar
);

router.put(
  '/change-password',
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword')
      .custom(validBcryptPassword)
      .withMessage('New password must contain at least 6 characters, no null bytes, and at most 72 UTF-8 bytes.'),
    body('confirmPassword')
      .notEmpty()
      .withMessage('Please confirm your new password.')
      .custom((value, { req }) => {
        if (value !== req.body.newPassword) {
          throw new Error('New password and confirmation do not match.');
        }
        return true;
      })
  ],
  handleValidation,
  userController.changePassword
);

module.exports = router;
