import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarRange, Eye, Search } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useDebounce } from '../../hooks/useDebounce';
import { BOOKING_STATUSES } from '../../utils/constants';
import { formatBookingDate, formatTime12h, getErrorMessage } from '../../utils/formatters';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/LoadingSkeleton';

export default function ManageBookingsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalCount: 0 });
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getBookings({
        search: debouncedSearch || undefined,
        status,
        page,
        pageSize: 15
      });
      setBookings(res.bookings || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, totalCount: 0 });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status, page]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Manage Bookings</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Monitor all peer tutoring session requests, schedules, and completion statuses.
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
            placeholder="Search by learner, tutor, or subject..."
            className="input-field pl-10"
          />
        </div>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-48"
        >
          {BOOKING_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s === 'All' ? 'All Statuses' : s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarRange}
          title="No bookings found"
          description="No session bookings match your current filter criteria."
        />
      ) : (
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="px-5 py-3.5">ID</th>
                    <th className="px-5 py-3.5">Learner</th>
                    <th className="px-5 py-3.5">Tutor</th>
                    <th className="px-5 py-3.5">Subject</th>
                    <th className="px-5 py-3.5">Schedule</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {bookings.map((b) => (
                    <tr key={b.bookingId} className="hover:bg-slate-50/60">
                      <td className="px-5 py-4 font-mono text-xs text-[#64748B]">#{b.bookingId}</td>
                      <td className="px-5 py-4 font-medium text-[#111827]">{b.learnerName}</td>
                      <td className="px-5 py-4 font-medium text-[#111827]">{b.tutorName}</td>
                      <td className="px-5 py-4 text-[#64748B]">{b.subjectName}</td>
                      <td className="px-5 py-4 text-xs text-[#64748B]">
                        <p className="font-medium text-[#111827]">
                          {formatBookingDate(b.bookingDate)}
                        </p>
                        <p>
                          {formatTime12h(b.startTime)} – {formatTime12h(b.endTime)}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={b.status} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedBooking(b)}
                          className="btn-secondary px-2.5 py-1.5 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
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

      <Modal
        isOpen={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title={selectedBooking ? `Booking #${selectedBooking.bookingId}` : 'Booking Details'}
        subtitle={selectedBooking ? selectedBooking.subjectName : ''}
      >
        {selectedBooking && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div>
                <p className="text-xs text-[#64748B]">Learner</p>
                <p className="font-semibold text-[#111827]">{selectedBooking.learnerName}</p>
                <p className="text-xs text-[#64748B]">{selectedBooking.learnerDepartment}</p>
              </div>
              <div>
                <p className="text-xs text-[#64748B]">Tutor</p>
                <p className="font-semibold text-[#111827]">{selectedBooking.tutorName}</p>
                <p className="text-xs text-[#64748B]">{selectedBooking.tutorDepartment}</p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] p-4">
              <div>
                <p className="text-xs text-[#64748B]">Scheduled Date &amp; Time</p>
                <p className="font-medium text-[#111827]">
                  {formatBookingDate(selectedBooking.bookingDate)} ·{' '}
                  {formatTime12h(selectedBooking.startTime)} –{' '}
                  {formatTime12h(selectedBooking.endTime)}
                </p>
              </div>
              <StatusBadge status={selectedBooking.status} />
            </div>

            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Learner Message
              </p>
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm text-[#111827]">
                {selectedBooking.message || 'No message provided.'}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
