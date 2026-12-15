import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Briefcase,
  Calendar,
  Clock,
  MapPin,
  Star
} from 'lucide-react';
import { tutorService } from '../../services/tutorService';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../../components/Avatar';
import StarRating from '../../components/StarRating';
import BookingModal from '../../components/BookingModal';
import EmptyState from '../../components/EmptyState';
import { formatDateTime, formatTime12h, getWeekdayName } from '../../utils/formatters';

export default function TutorProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const [tutor, setTutor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [preselectedSubjectId, setPreselectedSubjectId] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError('');
    tutorService
      .getTutorById(id)
      .then((res) => setTutor(res.tutor))
      .catch((err) => setError(err?.response?.data?.message || 'Tutor profile could not be loaded.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="card animate-pulse p-8">
          <div className="flex items-center gap-5">
            <div className="h-20 w-20 rounded-full bg-slate-200" />
            <div className="space-y-3 flex-1">
              <div className="h-6 w-1/3 rounded bg-slate-200" />
              <div className="h-4 w-1/4 rounded bg-slate-100" />
            </div>
          </div>
          <div className="mt-8 h-32 rounded-xl bg-slate-100" />
        </div>
      </div>
    );
  }

  if (error || !tutor) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <EmptyState
          title="Tutor Profile Unavailable"
          description={error || 'This tutor profile could not be found.'}
          action={
            <Link to="/tutors" className="btn-primary">
              Back to Find Tutors
            </Link>
          }
        />
      </div>
    );
  }

  const isSelf = Number(user?.userId) === Number(tutor.tutorId);
  const canBook = !isSelf && !isAdmin && tutor.offerings.length > 0 && tutor.availability.length > 0;

  const openBooking = (subjectId = null) => {
    setPreselectedSubjectId(subjectId);
    setBookingModalOpen(true);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#111827]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      {/* Profile Header Card */}
      <div className="card p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <Avatar name={tutor.fullName} src={tutor.profileImage} size="xl" />
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
                  {tutor.fullName}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                  <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                  {tutor.averageRating > 0 ? tutor.averageRating.toFixed(1) : 'New Tutor'}
                  <span className="font-normal text-amber-700/80">
                    ({tutor.reviewCount} {tutor.reviewCount === 1 ? 'review' : 'reviews'})
                  </span>
                </span>
              </div>

              <p className="mt-1 text-sm font-medium text-[#4F46E5]">
                {tutor.department || 'University Student'}
              </p>

              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#64748B]">
                {tutor.bio || 'Peer tutor offering collaborative academic support on campus.'}
              </p>

              <p className="mt-3 text-xs text-[#64748B]">
                Member since {formatDateTime(tutor.memberSince)} · Free voluntary peer tutoring
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              disabled={!canBook}
              onClick={() => openBooking(null)}
              className="btn-primary w-full px-6 py-3 md:w-auto"
            >
              <Calendar className="h-4 w-4" />
              {isSelf ? 'Your Public Profile' : 'Book Session'}
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Subjects Offered & Reviews */}
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-6">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-[#4F46E5]" />
                <h2 className="text-lg font-semibold text-[#111827]">Subjects Offered</h2>
              </div>
              <span className="text-xs font-medium text-[#64748B]">
                {tutor.offerings.length} {tutor.offerings.length === 1 ? 'subject' : 'subjects'}
              </span>
            </div>

            {tutor.offerings.length === 0 ? (
              <p className="py-6 text-sm text-[#64748B]">
                This student has not published any teaching offerings yet.
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                {tutor.offerings.map((offering) => (
                  <div
                    key={offering.offeringId}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-semibold text-[#111827]">
                          {offering.subjectName}
                        </h3>
                        {offering.description && (
                          <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
                            {offering.description}
                          </p>
                        )}
                      </div>
                      {canBook && (
                        <button
                          type="button"
                          onClick={() => openBooking(offering.subjectId)}
                          className="btn-secondary py-1.5 text-xs"
                        >
                          Request {offering.subjectName}
                        </button>
                      )}
                    </div>

                    <div className="mt-4 grid gap-2.5 text-xs text-[#64748B] sm:grid-cols-2">
                      {offering.qualifications && (
                        <div className="flex items-center gap-2">
                          <Award className="h-4 w-4 shrink-0 text-[#4F46E5]" />
                          <span>
                            <strong className="text-[#111827]">Qualifications:</strong>{' '}
                            {offering.qualifications}
                          </span>
                        </div>
                      )}
                      {offering.experience && (
                        <div className="flex items-center gap-2">
                          <Briefcase className="h-4 w-4 shrink-0 text-[#4F46E5]" />
                          <span>
                            <strong className="text-[#111827]">Experience:</strong>{' '}
                            {offering.experience}
                          </span>
                        </div>
                      )}
                      {offering.teachingPreferences && (
                        <div className="flex items-center gap-2 sm:col-span-2">
                          <MapPin className="h-4 w-4 shrink-0 text-[#16A34A]" />
                          <span>
                            <strong className="text-[#111827]">Preferences:</strong>{' '}
                            {offering.teachingPreferences}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Student Reviews */}
          <section className="card p-6">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
              <div className="flex items-center gap-2">
                <Star className="h-5 w-5 text-[#F59E0B]" />
                <h2 className="text-lg font-semibold text-[#111827]">Peer Reviews</h2>
              </div>
              <span className="text-xs font-medium text-[#64748B]">
                {tutor.reviewCount} verified {tutor.reviewCount === 1 ? 'review' : 'reviews'}
              </span>
            </div>

            {tutor.reviews.length === 0 ? (
              <p className="py-6 text-sm text-[#64748B]">
                No peer reviews yet. Complete a session with {tutor.fullName} to leave the first review.
              </p>
            ) : (
              <div className="mt-5 divide-y divide-[#E2E8F0]">
                {tutor.reviews.map((rev) => (
                  <div key={rev.reviewId} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Avatar
                          name={rev.learnerName}
                          src={rev.learnerProfileImage}
                          size="sm"
                        />
                        <div>
                          <p className="text-sm font-semibold text-[#111827]">{rev.learnerName}</p>
                          <p className="text-xs text-[#64748B]">
                            {rev.subjectName} · {formatDateTime(rev.createdAt)}
                          </p>
                        </div>
                      </div>
                      <StarRating rating={rev.rating} size={15} />
                    </div>
                    {rev.comment && (
                      <p className="mt-2.5 text-sm leading-relaxed text-[#64748B]">
                        {rev.comment}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Weekly Availability */}
        <div className="space-y-6">
          <section className="card p-6">
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-4">
              <Clock className="h-5 w-5 text-[#4F46E5]" />
              <h2 className="text-lg font-semibold text-[#111827]">Weekly Availability</h2>
            </div>

            {tutor.availability.length === 0 ? (
              <p className="py-6 text-sm text-[#64748B]">
                This tutor has not published weekly time slots yet.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {tutor.availability.map((slot) => (
                  <div
                    key={slot.availabilityId}
                    className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
                  >
                    <span className="font-medium text-[#111827]">
                      {getWeekdayName(slot.dayOfWeek)}
                    </span>
                    <span className="text-xs font-semibold text-[#4F46E5]">
                      {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {canBook && (
              <button
                type="button"
                onClick={() => openBooking(null)}
                className="btn-primary mt-5 w-full"
              >
                Request a Time Slot
              </button>
            )}
          </section>
        </div>
      </div>

      <BookingModal
        isOpen={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        tutor={tutor}
        preselectedSubjectId={preselectedSubjectId}
      />
    </div>
  );
}
