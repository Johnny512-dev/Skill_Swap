const { asyncHandler } = require('../middleware/errorMiddleware');
const bookingService = require('../services/bookingService');

const createBooking = asyncHandler(async (req, res) => {
  const { tutorId, subjectId, bookingDate, startTime, endTime, message } = req.body;
  const booking = await bookingService.createBooking(req.user.userId, {
    tutorId: Number(tutorId),
    subjectId: Number(subjectId),
    bookingDate,
    startTime,
    endTime,
    message
  });

  res.status(201).json({
    success: true,
    message: 'Booking request submitted successfully.',
    booking
  });
});

const getMyBookings = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const bookings = await bookingService.getMyBookings(req.user.userId, status);
  res.status(200).json({
    success: true,
    bookings
  });
});

const getIncomingBookings = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const bookings = await bookingService.getIncomingBookings(req.user.userId, status);
  res.status(200).json({
    success: true,
    bookings
  });
});

const acceptBooking = asyncHandler(async (req, res) => {
  const bookingId = Number(req.params.id);
  const booking = await bookingService.acceptBooking(bookingId, req.user.userId);
  res.status(200).json({
    success: true,
    message: 'Booking request accepted.',
    booking
  });
});

const rejectBooking = asyncHandler(async (req, res) => {
  const bookingId = Number(req.params.id);
  const booking = await bookingService.rejectBooking(bookingId, req.user.userId);
  res.status(200).json({
    success: true,
    message: 'Booking request rejected.',
    booking
  });
});

const cancelBooking = asyncHandler(async (req, res) => {
  const bookingId = Number(req.params.id);
  const booking = await bookingService.cancelBooking(bookingId, req.user.userId);
  res.status(200).json({
    success: true,
    message: 'Booking cancelled.',
    booking
  });
});

const completeBooking = asyncHandler(async (req, res) => {
  const bookingId = Number(req.params.id);
  const booking = await bookingService.completeBooking(bookingId, req.user.userId);
  res.status(200).json({
    success: true,
    message: 'Session marked as completed.',
    booking
  });
});

module.exports = {
  createBooking,
  getMyBookings,
  getIncomingBookings,
  acceptBooking,
  rejectBooking,
  cancelBooking,
  completeBooking
};
