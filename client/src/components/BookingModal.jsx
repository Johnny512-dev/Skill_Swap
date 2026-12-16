import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Calendar, Clock, MessageSquare } from 'lucide-react';
import Modal from './Modal';
import Avatar from './Avatar';
import { useAuth } from '../context/AuthContext';
import { tutorService } from '../services/tutorService';
import { bookingService } from '../services/bookingService';
import {
  buildBookableIntervals,
  formatTime12h,
  getErrorMessage,
  getUpcomingDatesForAvailability,
  getWeekdayName, localDateKey
} from '../utils/formatters';

const EMPTY = [];

export default function BookingModal({
  isOpen,
  onClose,
  tutor,
  preselectedSubjectId = null,
  onSuccess = null
}) {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const navigate = useNavigate();

  const [tutorDetails, setTutorDetails] = useState(tutor);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [subjectId, setSubjectId] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [selectedInterval, setSelectedInterval] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!isOpen || !tutor) return;
    let active = true;
    setTutorDetails(tutor);
    setLoadingDetails(false);
    setMessage('');

    const needsFetch = !tutor.offerings || !tutor.availability;
    if (needsFetch) {
      setLoadingDetails(true);
      tutorService
        .getTutorById(tutor.tutorId)
        .then((res) => { if (active) setTutorDetails(res.tutor); })
        .catch(() => { if (active) setTutorDetails(tutor); })
        .finally(() => { if (active) setLoadingDetails(false); });
    } else {
      setTutorDetails(tutor);
    }
    return () => { active = false; };
  }, [isOpen, tutor]);

  const offerings = useMemo(() => tutorDetails?.offerings || EMPTY, [tutorDetails]);
  const availability = useMemo(() => tutorDetails?.availability || EMPTY, [tutorDetails]);

  const upcomingDates = useMemo(
    () => getUpcomingDatesForAvailability(availability, 21),
    [availability]
  );

  // Set default subject and date once details are ready
  useEffect(() => {
    if (!isOpen) return;
    if (preselectedSubjectId && offerings.some(o => String(o.subjectId) === String(preselectedSubjectId))) {
      setSubjectId(String(preselectedSubjectId));
    } else if (offerings.length > 0) {
      setSubjectId(String(offerings[0].subjectId));
    } else {
      setSubjectId('');
    }
  }, [isOpen, preselectedSubjectId, offerings]);

  useEffect(() => {
    if (!isOpen) return;
    if (upcomingDates.length > 0) {
      setBookingDate(upcomingDates[0].date);
    } else {
      setBookingDate('');
    }
  }, [isOpen, upcomingDates]);

  // Compute bookable time intervals for the chosen date
  const intervalsForDate = useMemo(() => {
    if (!bookingDate) return [];
    const [y, m, d] = bookingDate.split('-').map(Number);
    if (!y || !m || !d) return [];
    const dow = new Date(y, m - 1, d).getDay();
    const daySlots = availability.filter((s) => Number(s.dayOfWeek) === dow);
    return [...new Map(daySlots.flatMap(slot => buildBookableIntervals(slot.startTime, slot.endTime, bookingDate)).map(slot => [`${slot.startTime}-${slot.endTime}`, slot])).values()].sort((a,b) => a.startTime.localeCompare(b.startTime));
  }, [bookingDate, availability]);

  useEffect(() => {
    if (intervalsForDate.length > 0) {
      const first = intervalsForDate[0];
      setSelectedInterval(`${first.startTime}-${first.endTime}`);
    } else {
      setSelectedInterval('');
    }
  }, [intervalsForDate]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isAuthenticated) {
      toast.error('Please log in to request a tutoring session.');
      onClose();
      navigate('/login');
      return;
    }

    if (isAdmin) {
      toast.error('Administrator accounts cannot book tutoring sessions.');
      return;
    }

    if (Number(user?.userId) === Number(tutorDetails?.tutorId)) {
      toast.error('You cannot book a session with yourself.');
      return;
    }

    if (!subjectId || !bookingDate || !selectedInterval) {
      toast.error('Please choose a subject, date, and available time slot.');
      return;
    }

    if (submitting || !intervalsForDate.some(s => `${s.startTime}-${s.endTime}` === selectedInterval)) return;
    const [startTime, endTime] = selectedInterval.split('-');
    setSubmitting(true);
    try {
      const res = await bookingService.createBooking({
        tutorId: tutorDetails.tutorId,
        subjectId: Number(subjectId),
        bookingDate,
        startTime,
        endTime,
        message
      });
      toast.success('Tutoring request sent! Track it in My Bookings.');
      onClose();
      onSuccess?.(res.booking);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!tutor) return null;

  const isSelf = Number(user?.userId) === Number(tutorDetails?.tutorId);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Book a Tutoring Session"
      subtitle="Request a free peer-to-peer study session"
      maxWidth="max-w-xl"
    >
      <div className="mb-5 flex items-center gap-3.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
        <Avatar name={tutorDetails?.fullName} src={tutorDetails?.profileImage} size="md" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#111827]">{tutorDetails?.fullName}</p>
          <p className="truncate text-xs text-[#64748B]">
            {tutorDetails?.department || 'University Student'}
          </p>
        </div>
      </div>

      {loadingDetails ? (
        <div className="space-y-3 py-6 animate-pulse">
          <div className="h-10 rounded-lg bg-slate-100" />
          <div className="h-24 rounded-lg bg-slate-100" />
        </div>
      ) : isSelf ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          You cannot request a tutoring session with your own account.
        </div>
      ) : offerings.length === 0 || availability.length === 0 ? (
        <div className="rounded-xl border border-[#E2E8F0] bg-slate-50 p-4 text-sm text-[#64748B]">
          This tutor has not published both subjects and weekly availability slots yet.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#111827]">Subject</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="input-field"
              required
            >
              {offerings.map((o) => (
                <option key={o.subjectId} value={o.subjectId}>
                  {o.subjectName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#111827]">
              <Calendar className="h-4 w-4 text-[#4F46E5]" />
              Select Available Date
            </label>
            <div className="mb-2.5 flex flex-wrap gap-2">
              {upcomingDates.slice(0, 6).map((item) => (
                <button
                  key={item.date}
                  type="button"
                  onClick={() => setBookingDate(item.date)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    bookingDate === item.date
                      ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
                      : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-slate-300 hover:text-[#111827]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <input
              type="date"
              value={bookingDate}
              min={localDateKey()}
              onChange={(e) => setBookingDate(e.target.value)}
              className="input-field"
              required
            />
            <p className="mt-1 text-xs text-[#64748B]">
              Tutor teaches on:{' '}
              {[...new Set(availability.map((a) => getWeekdayName(a.dayOfWeek, true)))].join(', ')}
            </p>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#111827]">
              <Clock className="h-4 w-4 text-[#4F46E5]" />
              Select Time Slot
            </label>
            {intervalsForDate.length === 0 ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                No available slots remain for this date. Please choose one of the tutor&apos;s active weekdays above.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {intervalsForDate.map((slot) => {
                  const value = `${slot.startTime}-${slot.endTime}`;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setSelectedInterval(value)}
                      className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                        selectedInterval === value
                          ? 'border-[#4F46E5] bg-[#4F46E5] text-white'
                          : 'border-[#E2E8F0] bg-white text-[#111827] hover:bg-slate-50'
                      }`}
                    >
                      {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-[#111827]">
              <MessageSquare className="h-4 w-4 text-[#4F46E5]" />
              What would you like help with?
            </label>
            <div className="mb-2 flex flex-wrap gap-2" aria-label="Suggested session goals">
              {['Explain core concepts', 'Practice exam questions', 'Review my assignment'].map(goal => <button type="button" key={goal} className="smart-chip" onClick={() => setMessage(prev => (prev ? prev + '\n' + goal : goal).slice(0, 1000))}>{goal}</button>)}
            </div>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={1000}
              placeholder="Share specific topics, assignments, or questions you want to cover..."
              className="input-field resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || intervalsForDate.length === 0}
              className="btn-primary"
            >
              {submitting ? 'Submitting...' : 'Submit Booking Request'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
