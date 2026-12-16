import { Link } from 'react-router-dom';
import { Award, Calendar, Clock, Star } from 'lucide-react';
import Avatar from './Avatar';
import { getWeekdayName } from '../utils/formatters';

export default function TutorCard({ tutor, onBookSession, currentUserId = null, saved = false, onToggleSaved = null }) {
  const isSelf = currentUserId && Number(currentUserId) === Number(tutor.tutorId);
  const offerings = tutor.offerings || tutor.subjects || [];
  const availability = tutor.availability || [];
  const primaryQualification = offerings.find((o) => o.qualifications)?.qualifications;

  const uniqueDays = [...new Set(availability.map((a) => Number(a.dayOfWeek)))];

  return (
    <div className="card flex flex-col justify-between p-5 transition-all hover:border-indigo-200 hover:shadow-elevated">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <Avatar name={tutor.fullName} src={tutor.profileImage} size="md" />
            <div className="min-w-0">
              <h3 className="truncate text-base font-semibold text-[#111827]">{tutor.fullName}</h3>
              <p className="truncate text-xs text-[#64748B]">
                {tutor.department || 'University Student'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
            <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
            <span>
              {Number(tutor.averageRating) > 0 ? Number(tutor.averageRating).toFixed(1) : 'New'}
            </span>
            {Number(tutor.reviewCount) > 0 && (
              <span className="font-normal text-amber-700/80">({tutor.reviewCount})</span>
            )}
          </div>
        </div>

        {tutor.bio && (
          <p className="mt-3.5 line-clamp-2 text-sm leading-relaxed text-[#64748B]">{tutor.bio}</p>
        )}

        <div className="mt-4 flex flex-wrap gap-1.5">
          {offerings.slice(0, 3).map((item) => (
            <span
              key={item.offeringId || item.subjectId}
              className="inline-flex items-center rounded-md border border-indigo-100 bg-[#EEF2FF] px-2.5 py-1 text-xs font-medium text-[#4F46E5]"
            >
              {item.subjectName}
            </span>
          ))}
          {offerings.length > 3 && (
            <span className="inline-flex items-center rounded-md border border-[#E2E8F0] bg-slate-50 px-2 py-1 text-xs font-medium text-[#64748B]">
              +{offerings.length - 3} more
            </span>
          )}
        </div>

        <div className="mt-4 space-y-1.5 text-xs text-[#64748B]">
          {primaryQualification && (
            <div className="flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5 shrink-0 text-[#6366F1]" />
              <span className="truncate">{primaryQualification}</span>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {uniqueDays.length > 0 ? (
              <>
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                <span className="truncate">
                  Available: {uniqueDays.map((d) => getWeekdayName(d, true)).join(', ')}
                </span>
              </>
            ) : (
              <>
                <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>No weekly slots published yet</span>
              </>
            )}
          </div>
        </div>
      </div>

      {onToggleSaved && <button type="button" className="smart-chip mt-4 self-start" aria-pressed={saved} onClick={onToggleSaved}>{saved ? '★ Saved' : '☆ Save tutor'}</button>}
      <div className="mt-5 flex items-center gap-2.5 border-t border-[#E2E8F0] pt-4">
        <Link
          to={`/tutors/${tutor.tutorId}`}
          className="btn-secondary flex-1 py-2 text-xs font-medium"
        >
          View Profile
        </Link>

        {onBookSession && (
          <button
            type="button"
            disabled={isSelf || uniqueDays.length === 0}
            onClick={() => onBookSession(tutor)}
            className="btn-primary flex-1 py-2 text-xs font-medium"
            title={
              isSelf
                ? 'You cannot book yourself'
                : uniqueDays.length === 0
                  ? 'Tutor has no published availability slots'
                  : 'Request a tutoring session'
            }
          >
            {isSelf ? 'Your Profile' : 'Book Session'}
          </button>
        )}
      </div>
    </div>
  );
}
