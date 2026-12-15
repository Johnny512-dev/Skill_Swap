const { asyncHandler } = require('../middleware/errorMiddleware');
const subjectService = require('../services/subjectService');

const getSubjects = asyncHandler(async (_req, res) => {
  const subjects = await subjectService.listSubjects();
  res.status(200).json({
    success: true,
    subjects
  });
});

const createSubject = asyncHandler(async (req, res) => {
  const { subjectName, description } = req.body;
  const subject = await subjectService.createSubject({ subjectName, description });
  res.status(201).json({
    success: true,
    message: 'Subject created successfully.',
    subject
  });
});

const updateSubject = asyncHandler(async (req, res) => {
  const subjectId = Number(req.params.id);
  const { subjectName, description } = req.body;
  const subject = await subjectService.updateSubject(subjectId, { subjectName, description });
  res.status(200).json({
    success: true,
    message: 'Subject updated successfully.',
    subject
  });
});

const deleteSubject = asyncHandler(async (req, res) => {
  const subjectId = Number(req.params.id);
  await subjectService.deleteSubject(subjectId);
  res.status(200).json({
    success: true,
    message: 'Subject deleted successfully.'
  });
});

module.exports = {
  getSubjects,
  createSubject,
  updateSubject,
  deleteSubject
};
