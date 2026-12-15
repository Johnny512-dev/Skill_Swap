const { asyncHandler } = require('../middleware/errorMiddleware');
const authService = require('../services/authService');

const register = asyncHandler(async (req, res) => {
  const { fullName, email, registrationNumber, password, department } = req.body;
  const result = await authService.registerStudent({
    fullName,
    email,
    registrationNumber,
    password,
    department
  });

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    ...result
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password, rememberMe } = req.body;
  const result = await authService.loginUser({ email, password, rememberMe });

  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    ...result
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user
  });
});

module.exports = {
  register,
  login,
  getMe
};
