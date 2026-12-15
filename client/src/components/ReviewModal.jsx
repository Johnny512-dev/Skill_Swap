import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from './Modal';
import StarRating from './StarRating';
import { reviewService } from '../services/reviewService';
import { formatBookingDate, getErrorMessage } from '../utils/formatters';

export default function ReviewModal({ isOpen, onClose, booking, onSuccess }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setRating(5);
      setComment('');
    }
  }, [isOpen]);

  if (!booking) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await reviewService.createReview({
        bookingId: booking.bookingId,
        rating,
        comment
      });
      toast.success('Thank you! Your review has been published.');
      onClose();
      onSuccess?.(res.review);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Rate & Review Session"
      subtitle={`${booking.subjectName} with ${booking.tutorName} (${formatBookingDate(booking.bookingDate)})`}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="mb-2 block text-sm font-medium text-[#111827]">Overall Rating</label>
          <div className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
            <StarRating rating={rating} size={26} interactive onChange={setRating} />
            <span className="text-sm font-medium text-[#111827]">{rating} / 5 stars</span>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#111827]">
            Written Feedback
          </label>
          <textarea
            rows={4}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={1500}
            placeholder="How clear, helpful, and well-prepared was your peer tutor?"
            className="input-field resize-none"
            required
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Submitting...' : 'Submit Review'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
