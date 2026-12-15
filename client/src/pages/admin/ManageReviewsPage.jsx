import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { MessageSquareWarning, Search, Trash2 } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useDebounce } from '../../hooks/useDebounce';
import StarRating from '../../components/StarRating';
import Pagination from '../../components/Pagination';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';

export default function ManageReviewsPage() {
  const [search, setSearch] = useState('');
  const [rating, setRating] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  const [reviews, setReviews] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalCount: 0 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getReviews({
        search: debouncedSearch || undefined,
        rating: rating || undefined,
        page,
        pageSize: 15
      });
      setReviews(res.reviews || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, totalCount: 0 });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, rating, page]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleDeleteReview = async (review) => {
    if (
      !window.confirm(
        `Remove this ${review.rating}-star review by ${review.learnerName} for ${review.tutorName}?`
      )
    ) {
      return;
    }

    setBusyId(review.reviewId);
    try {
      await adminService.deleteReview(review.reviewId);
      toast.success('Review moderated and removed.');
      setReviews((prev) => prev.filter((r) => r.reviewId !== review.reviewId));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Manage Reviews</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Moderate peer feedback and remove inappropriate reviews to maintain platform integrity.
        </p>
      </div>

      <div className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by reviewer, tutor, subject, or comment text..."
            className="input-field pl-10"
          />
        </div>

        <select
          value={rating}
          onChange={(e) => {
            setRating(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-44"
        >
          <option value="">All Ratings</option>
          <option value="5">5 Stars</option>
          <option value="4">4 Stars</option>
          <option value="3">3 Stars</option>
          <option value="2">2 Stars</option>
          <option value="1">1 Star</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={5} />
      ) : reviews.length === 0 ? (
        <EmptyState
          icon={MessageSquareWarning}
          title="No reviews match your filters"
          description="Try clearing the search box or rating filter."
        />
      ) : (
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="px-5 py-3.5">Learner → Tutor</th>
                    <th className="px-5 py-3.5">Subject</th>
                    <th className="px-5 py-3.5">Rating</th>
                    <th className="px-5 py-3.5">Comment</th>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5 text-right">Moderate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {reviews.map((r) => (
                    <tr key={r.reviewId} className="hover:bg-slate-50/60">
                      <td className="px-5 py-4">
                        <p className="font-medium text-[#111827]">{r.learnerName}</p>
                        <p className="text-xs text-[#64748B]">for {r.tutorName}</p>
                      </td>
                      <td className="px-5 py-4 text-[#64748B]">{r.subjectName}</td>
                      <td className="px-5 py-4">
                        <StarRating rating={r.rating} size={15} showValue />
                      </td>
                      <td className="max-w-md px-5 py-4 text-xs leading-relaxed text-[#111827]">
                        {r.comment || '—'}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#64748B]">
                        {formatDateTime(r.createdAt)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          disabled={busyId === r.reviewId}
                          onClick={() => handleDeleteReview(r)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#EF4444] hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalCount={pagination.totalCount}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
