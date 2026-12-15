const { asyncHandler } = require('../middleware/errorMiddleware');
const userService = require('../services/userService');

const getProfile = asyncHandler(async (req, res) => {
  const profile = await userService.getProfileWithOfferings(req.user.userId);
  res.status(200).json({
    success: true,
    profile
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { fullName, bio, department, profileImage } = req.body;
  const user = await userService.updateProfile(req.user.userId, {
    fullName,
    bio,
    department,
    profileImage
  });

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user
  });
});

const uploadAvatar = asyncHandler(async (req, res) => {
  const { imageData } = req.body;
  const profileImage = await userService.saveUploadedAvatar(req.user.userId, imageData);

  res.status(200).json({
    success: true,
    message: 'Profile photo updated successfully.',
    profileImage
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  await userService.changePassword(req.user.userId, { currentPassword, newPassword });

  res.status(200).json({
    success: true,
    message: 'Password changed successfully.'
  });
});

module.exports = {
  getProfile,
  updateProfile,
  uploadAvatar,
  changePassword
};
