import SessionActions from '../../components/SessionActions';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  CalendarRange,
  Check,
  CheckCircle2,
  Eye,
  Star,
  X,
  XCircle
} from 'lucide-react';
import { bookingService } from '../../services/bookingService';
import { BOOKING_STATUSES } from '../../utils/constants';
import { formatBookingDate, formatTime12h, getErrorMessage } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import Avatar from '../../components/Avatar';
import Modal from '../../components/Modal';
import ReviewModal from '../../components/ReviewModal';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/LoadingSkeleton';

export default function MyBookingsPage() {
  const [params, setParams] = useSearchParams();
  const statusFilter = BOOKING_STATUSES.includes(params.get('status')) ? params.get('status') : 'All';
  const setStatusFilter = status => setParams(status === 'All' ? {} : {status});
  const [learnerBookings, setLearnerBookings] = useState([]);
  const [tutorBookings, setTutorBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const [detailBooking, setDetailBooking] = useState(null);
  const [reviewBooking, setReviewBooking] = useState(null);

  const sequence = useRef(0);
  const loadBookings = useCallback(async () => {
    const request = ++sequence.current;
    setLoading(true);
    try {
      const [myRes, incomingRes] = await Promise.all([
        bookingService.getMyBookings(statusFilter),
        bookingService.getIncomingBookings(statusFilter)
      ]);
      if (request !== sequence.current) return;
      setLearnerBookings(myRes.bookings || []);
      setTutorBookings(incomingRes.bookings || []);
    } catch (err) {
      if (request === sequence.current) toast.error(getErrorMessage(err));
    } finally {
      if (request === sequence.current) setLoading(false);
    }
  }, [statusFilter]);

  const latestLoader = useRef(loadBookings);
  latestLoader.current = loadBookings;
  useEffect(() => {
    loadBookings();
    return () => { sequence.current++; };
  }, [loadBookings]);

  useEffect(() => {
    const id = Number(params.get('booking'));
    if (loading || !id) return;
    const booking = [...learnerBookings, ...tutorBookings].find(b => Number(b.bookingId) === id);
    if (booking) setDetailBooking({ ...booking, viewerRole: tutorBookings.includes(booking) ? 'Tutor' : 'Learner' });
    const next = new URLSearchParams(params); next.delete('booking');
    setParams(next, { replace: true });
  }, [loading, learnerBookings, tutorBookings, params, setParams]);

  const handleAction = async (bookingId, actionFn, successMsg, confirmMsg = null) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setBusyId(bookingId);
    try {
      await actionFn(bookingId);
      toast.success(successMsg);
      await latestLoader.current();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">My Bookings</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Manage sessions you requested as a learner and incoming requests as a tutor.
          </p>
        </div>

        <Link to="/dashboard/tutors" className="btn-primary self-start sm:self-auto">
          Book New Session
        </Link>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {BOOKING_STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              statusFilter === status
                ? 'border-[#4F46E5] bg-[#4F46E5] text-white'
                : 'border-[#E2E8F0] bg-white text-[#64748B] hover:bg-slate-50 hover:text-[#111827]'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-6">
          <TableSkeleton rows={4} cols={5} />
          <TableSkeleton rows={4} cols={5} />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Section 1: As a Learner */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#111827]">
                As a Learner ({learnerBookings.length})
              </h2>
            </div>

            {learnerBookings.length === 0 ? (
              <EmptyState
                icon={CalendarRange}
                title="No learner bookings match this filter"
                description="When you book sessions with peer tutors, they will appear here with real-time status updates."
                action={
                  <Link to="/dashboard/tutors" className="btn-secondary text-xs">
                    Browse Tutors
                  </Link>
                }
              />
            ) : (
              <div className="card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      <tr>
                        <th className="px-5 py-3.5">Tutor</th>
                        <th className="px-5 py-3.5">Subject</th>
                        <th className="px-5 py-3.5">Date</th>
                        <th className="px-5 py-3.5">Time</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {learnerBookings.map((b) => (
                        <tr key={b.bookingId} className="hover:bg-slate-50/60">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <Avatar name={b.tutorName} src={b.tutorProfileImage} size="sm" />
                              <div>
                                <Link
                                  to={`/tutors/${b.tutorId}`}
                                  className="font-medium text-[#111827] hover:text-[#4F46E5]"
                                >
                                  {b.tutorName}
                                </Link>
                                <p className="text-xs text-[#64748B]">{b.tutorDepartment}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 font-medium text-[#111827]">{b.subjectName}</td>
                          <td className="px-5 py-4 text-[#64748B]">
                            {formatBookingDate(b.bookingDate)}
                          </td>
                          <td className="px-5 py-4 text-[#64748B]">
                            {formatTime12h(b.startTime)} – {formatTime12h(b.endTime)}
                          </td>
                          <td className="px-5 py-4">
                            <StatusBadge status={b.status} />
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex flex-wrap items-center justify-end gap-2">
                              <SessionActions booking={b} />
                              <button
                                type="button"
                                onClick={() => setDetailBooking({ ...b, viewerRole: 'Learner' })}
                                className="btn-secondary px-2.5 py-1.5 text-xs"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Details
                              </button>

                              {['Pending', 'Accepted'].includes(b.status) && (
                                <button
                                  type="button"
                                  disabled={busyId === b.bookingId}
                                  onClick={() =>
                                    handleAction(
                                      b.bookingId,
                                      bookingService.cancelBooking,
                                      'Booking cancelled.',
                                      'Cancel this tutoring session request?'
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#EF4444] hover:bg-red-50 disabled:opacity-50"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  Cancel
                                </button>
                              )}

                              {b.status === 'Completed' && !b.reviewId && (
                                <button
                                  type="button"
                                  onClick={() => setReviewBooking(b)}
                                  className="btn-primary px-2.5 py-1.5 text-xs"
                                >
                                  <Star className="h-3.5 w-3.5" />
                                  Review
                                </button>
                              )}

                              {b.status === 'Completed' && b.reviewId && (
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#16A34A]">
                                  <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                                  {b.reviewRating}/5
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>

          {/* Section 2: As a Tutor */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#111827]">
                As a Tutor ({tutorBookings.length})
              </h2>
            </div>

            {tutorBookings.length === 0 ? (
              <EmptyState
                icon={CalendarRange}
                title="No incoming tutor requests match this filter"
                description="Students who request a session for your listed subjects will appear here for you to accept or manage."
              />
            ) : (
              <div className="card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      <tr>
                        <th className="px-5 py-3.5">Learner</th>
                        <th className="px-5 py-3.5">Subject</th>
                        <th className="px-5 py-3.5">Date</th>
                        <th className="px-5 py-3.5">Time</th>
                        <th className="px-5 py-3.5">Status</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {tutorBookings.map((b) => (
                        <tr key={b.bookingId} className="hover:bg-slate-50/60">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <Avatar name={b.learnerName} src={b.learnerProfileImage} size="sm" />
                              <div>
                                <p className="font-medium text-[#111827]">{b.learnerName}</p>
                                <p className="text-xs text-[#64748B]">
                                  {b.learnerDepartment || 'Student'}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4 font-medium text-[#111827]">{b.subjectName}</td>
                          <td className="px-5 py-4 text-[#64748B]">
                            {formatBookingDate(b.bookingDate)}
                          </td>
                          <td className="px-5 py-4 text-[#64748B]">
                            {formatTime12h(b.startTime)} – {formatTime12h(b.endTime)}
                          </td>
                          <td className="px-5 py-4">
                            <StatusBadge status={b.status} />
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex flex-wrap items-center justify-end gap-2">
                              <SessionActions booking={b} />
                              <button
                                type="button"
                                onClick={() => setDetailBooking({ ...b, viewerRole: 'Tutor' })}
                                className="btn-secondary px-2.5 py-1.5 text-xs"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                Details
                              </button>

                              {b.status === 'Pending' && (
                                <>
                                  <button
                                    type="button"
                                    disabled={busyId === b.bookingId}
                                    onClick={() =>
                                      handleAction(
                                        b.bookingId,
                                        bookingService.acceptBooking,
                                        'Session accepted!'
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-[#16A34A] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    Accept
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyId === b.bookingId}
                                    onClick={() =>
                                      handleAction(
                                        b.bookingId,
                                        bookingService.rejectBooking,
                                        'Booking request declined.',
                                        'Reject this booking request?'
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#EF4444] hover:bg-red-50 disabled:opacity-50"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    Reject
                                  </button>
                                </>
                              )}

                              {b.status === 'Accepted' && (
                                <>
                                  <button
                                    type="button"
                                    disabled={busyId === b.bookingId}
                                    onClick={() =>
                                      handleAction(
                                        b.bookingId,
                                        bookingService.completeBooking,
                                        'Session marked as completed!'
                                      )
                                    }
                                    className="btn-primary px-2.5 py-1.5 text-xs"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Complete
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busyId === b.bookingId}
                                    onClick={() =>
                                      handleAction(
                                        b.bookingId,
                                        bookingService.cancelBooking,
                                        'Accepted session cancelled.',
                                        'Cancel this accepted session?'
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#EF4444] hover:bg-red-50 disabled:opacity-50"
                                  >
                                    Cancel
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Booking Details Modal */}
      <Modal
        isOpen={Boolean(detailBooking)}
        onClose={() => setDetailBooking(null)}
        title="Booking Details"
        subtitle={
          detailBooking
            ? `${detailBooking.subjectName} · ${formatBookingDate(detailBooking.bookingDate)}`
            : ''
        }
      >
        {detailBooking && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div>
                <p className="text-xs text-[#64748B]">
                  {detailBooking.viewerRole === 'Tutor' ? 'Learner' : 'Tutor'}
                </p>
                <p className="font-semibold text-[#111827]">
                  {detailBooking.viewerRole === 'Tutor'
                    ? detailBooking.learnerName
                    : detailBooking.tutorName}
                </p>
                <p className="text-xs text-[#64748B]">
                  {detailBooking.viewerRole === 'Tutor'
                    ? detailBooking.learnerDepartment
                    : detailBooking.tutorDepartment}
                </p>
              </div>
              <StatusBadge status={detailBooking.status} />
            </div>

            <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#E2E8F0] p-4">
              <div>
                <p className="text-xs text-[#64748B]">Date</p>
                <p className="mt-0.5 font-medium text-[#111827]">
                  {formatBookingDate(detailBooking.bookingDate)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Time Slot</p>
                <p className="mt-0.5 font-medium text-[#111827]">
                  {formatTime12h(detailBooking.startTime)} – {formatTime12h(detailBooking.endTime)}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Session Notes / Message
              </p>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm text-[#111827]">
                {detailBooking.message || 'No additional notes provided.'}
              </div>
            </div>

            <SessionActions booking={detailBooking} />
            {detailBooking.reviewId && (
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Submitted Review ({detailBooking.reviewRating}/5)
                </p>
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-sm text-[#111827]">
                  {detailBooking.reviewComment || 'Rated without written comment.'}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ReviewModal
        isOpen={Boolean(reviewBooking)}
        onClose={() => setReviewBooking(null)}
        booking={reviewBooking}
        onSuccess={() => latestLoader.current()}
      />
    </div>
  );
}
