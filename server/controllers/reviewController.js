const { asyncHandler } = require('../middleware/errorMiddleware');
const reviewService = require('../services/reviewService');

const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, comment } = req.body;
  const review = await reviewService.createReview(req.user.userId, {
    bookingId: Number(bookingId),
    rating: Number(rating),
    comment
  });

  res.status(201).json({
    success: true,
    message: 'Thank you! Your review has been submitted.',
    review
  });
});

const getTutorReviews = asyncHandler(async (req, res) => {
  const tutorId = Number(req.params.tutorId);
  const data = await reviewService.getTutorReviews(tutorId);
  res.status(200).json({
    success: true,
    ...data
  });
});

const getMyReviews = asyncHandler(async (req, res) => {
  const data = await reviewService.getMyReviewsOverview(req.user.userId);
  res.status(200).json({
    success: true,
    ...data
  });
});

module.exports = {
  createReview,
  getTutorReviews,
  getMyReviews
};
