import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { GraduationCap, Search, Star } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { subjectService } from '../../services/subjectService';
import { useDebounce } from '../../hooks/useDebounce';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { getErrorMessage } from '../../utils/formatters';

export default function ManageTutorsPage() {
  const [search, setSearch] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  const [subjects, setSubjects] = useState([]);
  const [offerings, setOfferings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalCount: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    subjectService
      .getSubjects()
      .then((res) => setSubjects(res.subjects || []))
      .catch(() => {});
  }, []);

  const loadOfferings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getTutors({
        search: debouncedSearch || undefined,
        subjectId: subjectId || undefined,
        page,
        pageSize: 15
      });
      setOfferings(res.offerings || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, totalCount: 0 });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, subjectId, page]);

  useEffect(() => {
    loadOfferings();
  }, [loadOfferings]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
          Manage Tutors &amp; Offerings
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Review subject offerings, tutor qualifications, and ratings across the university.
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
            placeholder="Search by tutor name, email, subject, or qualifications..."
            className="input-field pl-10"
          />
        </div>

        <select
          value={subjectId}
          onChange={(e) => {
            setSubjectId(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-56"
        >
          <option value="">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.subjectId} value={s.subjectId}>
              {s.subjectName}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={5} />
      ) : offerings.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No tutor offerings found"
          description="No peer tutor subject offerings match your current search or subject filter."
        />
      ) : (
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="px-5 py-3.5">Tutor</th>
                    <th className="px-5 py-3.5">Subject</th>
                    <th className="px-5 py-3.5">Qualifications &amp; Experience</th>
                    <th className="px-5 py-3.5">Rating</th>
                    <th className="px-5 py-3.5">Account</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {offerings.map((item) => (
                    <tr key={item.offeringId} className="hover:bg-slate-50/60">
                      <td className="px-5 py-4">
                        <Link
                          to={`/tutors/${item.tutorId}`}
                          className="font-medium text-[#111827] hover:text-[#4F46E5]"
                        >
                          {item.tutorName}
                        </Link>
                        <p className="text-xs text-[#64748B]">
                          {item.registrationNumber} · {item.department || 'Student'}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex rounded-md bg-[#EEF2FF] px-2.5 py-1 text-xs font-medium text-[#4F46E5]">
                          {item.subjectName}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-xs font-medium text-[#111827]">
                          {item.qualifications || '—'}
                        </p>
                        <p className="mt-0.5 text-xs text-[#64748B]">{item.experience || '—'}</p>
                      </td>
                      <td className="px-5 py-4">
                        <div className="inline-flex items-center gap-1 text-xs font-medium text-[#111827]">
                          <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                          <span>
                            {item.averageRating > 0 ? item.averageRating.toFixed(1) : 'New'}
                          </span>
                          <span className="text-[#64748B]">({item.reviewCount})</span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={item.accountStatus} />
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
