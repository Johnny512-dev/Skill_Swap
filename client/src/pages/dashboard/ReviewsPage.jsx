import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { dateKey, periods, ranges } from '../../utils/progress';
import toast from 'react-hot-toast';
import { MessageSquare, Star } from 'lucide-react';
import { reviewService } from '../../services/reviewService';
import Avatar from '../../components/Avatar';
import StarRating from '../../components/StarRating';
import ReviewModal from '../../components/ReviewModal';
import EmptyState from '../../components/EmptyState';
import {
  formatBookingDate,
  formatDateTime,
  formatTime12h,
  getErrorMessage
} from '../../utils/formatters';

export default function ReviewsPage() {
  const [raw, setData] = useState({ received: [], given: [], pendingToReview: [] });
  const [loading, setLoading] = useState(true);
  const [params, setParams] = useSearchParams();
  const activeTab = ['received', 'given', 'pending'].includes(params.get('tab'))
    ? params.get('tab')
    : raw.pendingToReview.length
      ? 'pending'
      : raw.received.length || !raw.given.length
        ? 'received'
        : 'given';
  const period = Object.hasOwn(periods, params.get('period')) ? params.get('period') : 'all';
  const dates = period === 'all' ? null : new Set(ranges(period).current);
  const inRange = (r) => !dates || dates.has(dateKey(new Date(r.createdAt)));
  const data = { ...raw, received: raw.received.filter(inRange), given: raw.given.filter(inRange) };
  const [selectedBooking, setSelectedBooking] = useState(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await reviewService.getMyReviews();
      setData({
        received: res.received || [],
        given: res.given || [],
        pendingToReview: res.pendingToReview || []
      });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const avgReceived =
    data.received.length > 0
      ? (
          data.received.reduce((acc, r) => acc + Number(r.rating), 0) / data.received.length
        ).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
            Ratings &amp; Reviews
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            See what learners said about your teaching and review your own tutors.
          </p>
        </div>

        <div className="card flex items-center gap-3 px-4 py-2.5">
          <Star className="h-5 w-5 fill-[#F59E0B] text-[#F59E0B]" />
          <div>
            <p className="text-sm font-bold text-[#111827]">
              {data.received.length > 0 ? `${avgReceived} / 5.0` : 'No rating for these dates'}
            </p>
            <p className="text-xs text-[#64748B]">
              {data.received.length} received {data.received.length === 1 ? 'review' : 'reviews'}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
        {[
          { key: 'pending', label: `To review (${data.pendingToReview.length})` },
          { key: 'received', label: `Received (${data.received.length})` },
          { key: 'given', label: `Given (${data.given.length})` }
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            aria-pressed={activeTab === tab.key}
            onClick={() => setParams({ tab: tab.key, period })}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              activeTab === tab.key
                ? 'bg-[#4F46E5] text-white'
                : 'border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#111827]'
            }`}
          >
            {tab.label}
          </button>
        ))}
        <select
          aria-label="Review period"
          className="input-field w-auto text-xs sm:ml-auto"
          title="Filter received and given reviews"
          value={period}
          onChange={(e) => setParams({ tab: activeTab, period: e.target.value })}
        >
          <option value="all">All dates</option>
          {Object.entries(periods).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="card animate-pulse p-6 space-y-4">
          <div className="h-16 rounded-xl bg-slate-100" />
          <div className="h-16 rounded-xl bg-slate-100" />
        </div>
      ) : activeTab === 'pending' ? (
        data.pendingToReview.length === 0 ? (
          <EmptyState
            icon={Star}
            title="All completed sessions reviewed"
            description="After a tutor marks a session completed, you can leave a 1–5 star rating and written feedback here."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {data.pendingToReview.map((b) => (
              <div
                key={b.bookingId}
                className="card flex flex-wrap items-center justify-between gap-4 p-5"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <Avatar name={b.tutorName} src={b.tutorProfileImage} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#111827]">{b.subjectName}</p>
                    <p className="truncate text-xs text-[#64748B]">with {b.tutorName}</p>
                    <p className="mt-1 text-xs text-[#64748B]">
                      {formatBookingDate(b.bookingDate)} · {formatTime12h(b.startTime)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBooking(b)}
                  className="btn-primary shrink-0 text-xs"
                >
                  Write Review
                </button>
              </div>
            ))}
          </div>
        )
      ) : activeTab === 'received' ? (
        data.received.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="No reviews received for these dates"
            description="Reviews left by learners after completing tutoring sessions with you will appear here."
          />
        ) : (
          <div className="space-y-4">
            {data.received.map((r) => (
              <div key={r.reviewId} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={r.learnerName} src={r.learnerProfileImage} size="sm" />
                    <div>
                      <p className="text-sm font-semibold text-[#111827]">{r.learnerName}</p>
                      <p className="text-xs text-[#64748B]">
                        {r.subjectName} · {formatDateTime(r.createdAt)}
                      </p>
                    </div>
                  </div>
                  <StarRating rating={r.rating} size={16} showValue />
                </div>
                {r.comment && (
                  <p className="mt-3 break-words text-sm leading-relaxed text-[#64748B]">
                    {r.comment}
                  </p>
                )}
              </div>
            ))}
          </div>
        )
      ) : data.given.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No reviews written for these dates"
          description="Your feedback helps fellow students discover helpful peer tutors."
        />
      ) : (
        <div className="space-y-4">
          {data.given.map((r) => (
            <div key={r.reviewId} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar name={r.tutorName} src={r.tutorProfileImage} size="sm" />
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">Tutor: {r.tutorName}</p>
                    <p className="text-xs text-[#64748B]">
                      {r.subjectName} · {formatDateTime(r.createdAt)}
                    </p>
                  </div>
                </div>
                <StarRating rating={r.rating} size={16} showValue />
              </div>
              {r.comment && (
                <p className="mt-3 break-words text-sm leading-relaxed text-[#64748B]">
                  {r.comment}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <ReviewModal
        isOpen={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        booking={selectedBooking}
        onSuccess={loadReviews}
      />
    </div>
  );
}
