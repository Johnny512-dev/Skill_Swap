const { asyncHandler } = require('../middleware/errorMiddleware');
const availabilityService = require('../services/availabilityService');

const getAvailabilityByTutor = asyncHandler(async (req, res) => {
  const tutorId = Number(req.params.tutorId);
  const slots = await availabilityService.getTutorAvailability(tutorId);
  res.status(200).json({
    success: true,
    slots
  });
});

const createAvailability = asyncHandler(async (req, res) => {
  const { dayOfWeek, startTime, endTime } = req.body;
  const slot = await availabilityService.createSlot(req.user.userId, {
    dayOfWeek: Number(dayOfWeek),
    startTime,
    endTime
  });

  res.status(201).json({
    success: true,
    message: 'Availability slot added.',
    slot
  });
});

const updateAvailability = asyncHandler(async (req, res) => {
  const availabilityId = Number(req.params.id);
  const { dayOfWeek, startTime, endTime } = req.body;
  const slot = await availabilityService.updateSlot(req.user.userId, availabilityId, {
    dayOfWeek: Number(dayOfWeek),
    startTime,
    endTime
  });

  res.status(200).json({
    success: true,
    message: 'Availability slot updated.',
    slot
  });
});

const deleteAvailability = asyncHandler(async (req, res) => {
  const availabilityId = Number(req.params.id);
  await availabilityService.deleteSlot(req.user.userId, availabilityId);
  res.status(200).json({
    success: true,
    message: 'Availability slot deleted.'
  });
});

module.exports = {
  getAvailabilityByTutor,
  createAvailability,
  updateAvailability,
  deleteAvailability
};
