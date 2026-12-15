const { asyncHandler } = require('../middleware/errorMiddleware');
const tutorService = require('../services/tutorService');

const getTutors = asyncHandler(async (req, res) => {
  const {
    search,
    subjectId,
    dayOfWeek,
    minRating,
    sortBy,
    page,
    pageSize
  } = req.query;

  const data = await tutorService.searchTutors({
    search,
    subjectId,
    dayOfWeek,
    minRating,
    sortBy,
    page,
    pageSize
  });

  res.status(200).json({
    success: true,
    ...data
  });
});

const getTutorById = asyncHandler(async (req, res) => {
  const tutorId = Number(req.params.id);
  const tutor = await tutorService.getTutorProfileById(tutorId);
  res.status(200).json({
    success: true,
    tutor
  });
});

const getMyOfferings = asyncHandler(async (req, res) => {
  const offerings = await tutorService.getMyOfferings(req.user.userId);
  res.status(200).json({
    success: true,
    offerings
  });
});

const createOffering = asyncHandler(async (req, res) => {
  const { subjectId, qualifications, experience, description, teachingPreferences } = req.body;
  const offering = await tutorService.createOffering(req.user.userId, {
    subjectId: Number(subjectId),
    qualifications,
    experience,
    description,
    teachingPreferences
  });

  res.status(201).json({
    success: true,
    message: 'Teaching offering added successfully.',
    offering
  });
});

const updateOffering = asyncHandler(async (req, res) => {
  const offeringId = Number(req.params.id);
  const { qualifications, experience, description, teachingPreferences } = req.body;
  const offering = await tutorService.updateOffering(req.user.userId, offeringId, {
    qualifications,
    experience,
    description,
    teachingPreferences
  });

  res.status(200).json({
    success: true,
    message: 'Teaching offering updated successfully.',
    offering
  });
});

const deleteOffering = asyncHandler(async (req, res) => {
  const offeringId = Number(req.params.id);
  await tutorService.deleteOffering(req.user.userId, offeringId);
  res.status(200).json({
    success: true,
    message: 'Teaching offering removed successfully.'
  });
});

module.exports = {
  getTutors,
  getTutorById,
  getMyOfferings,
  createOffering,
  updateOffering,
  deleteOffering
};
