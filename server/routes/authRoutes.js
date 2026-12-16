const { validBcryptPassword } = require('../services/inputSafety');
const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');

const router = express.Router();

router.post(
  '/register',
  [
    body('fullName')
      .trim()
      .isLength({ min: 2, max: 150 })
      .withMessage('Full name must be between 2 and 150 characters.'),
    body('email')
      .trim()
      .isEmail()
      .withMessage('Please enter a valid university email address.')
      .isLength({ max: 255 }),
    body('registrationNumber')
      .trim()
      .isLength({ min: 2, max: 50 })
      .withMessage('Student registration number must be between 2 and 50 characters.'),
    body('password')
      .custom(validBcryptPassword)
      .withMessage('Password must contain at least 6 characters, no null bytes, and at most 72 UTF-8 bytes.'),
    body('confirmPassword')
      .notEmpty()
      .withMessage('Please confirm your password.')
      .custom((value, { req }) => {
        if (value !== req.body.password) {
          throw new Error('Passwords do not match.');
        }
        return true;
      }),
    body('department')
      .optional({ nullable: true, checkFalsy: true })
      .trim()
      .isLength({ max: 150 })
      .withMessage('Department cannot exceed 150 characters.')
  ],
  handleValidation,
  authController.register
);

router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address.'),
    body('password').notEmpty().withMessage('Password is required.'),
    body('rememberMe').optional().isBoolean()
  ],
  handleValidation,
  authController.login
);

router.post('/logout', authenticate, (req,res) => { require('../services/sessionSecurity').revoke(req.authToken, req.authExpiry); res.json({success:true}); });

router.get('/me', authenticate, authController.getMe);

module.exports = router;
