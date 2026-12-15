import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Search, UserCheck, UserX, Users } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useDebounce } from '../../hooks/useDebounce';
import Avatar from '../../components/Avatar';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';

export default function ManageStudentsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalCount: 0 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getUsers({
        search: debouncedSearch || undefined,
        role: 'Student',
        status,
        page,
        pageSize: 12
      });
      setUsers(res.users || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, totalCount: 0 });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status, page]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const handleToggleStatus = async (student) => {
    const nextStatus = student.accountStatus === 'Active' ? 'Inactive' : 'Active';
    const actionWord = nextStatus === 'Inactive' ? 'deactivate' : 'activate';
    if (!window.confirm(`Are you sure you want to ${actionWord} ${student.fullName}'s account?`)) {
      return;
    }

    setBusyId(student.userId);
    try {
      await adminService.updateUserStatus(student.userId, nextStatus);
      toast.success(`${student.fullName} is now ${nextStatus}.`);
      setUsers((prev) =>
        prev.map((u) =>
          u.userId === student.userId ? { ...u, accountStatus: nextStatus } : u
        )
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Manage Students</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Search university student accounts and activate or deactivate platform access.
        </p>
      </div>

      {/* Filters */}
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
            placeholder="Search by name, email, registration number, or department..."
            className="input-field pl-10"
          />
        </div>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-44"
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching student accounts"
          description="Try adjusting your search query or account status filter."
        />
      ) : (
        <div className="space-y-4">
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="px-5 py-3.5">Student</th>
                    <th className="px-5 py-3.5">Reg. Number</th>
                    <th className="px-5 py-3.5">Department</th>
                    <th className="px-5 py-3.5">Activity</th>
                    <th className="px-5 py-3.5">Joined</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {users.map((u) => (
                    <tr key={u.userId} className="hover:bg-slate-50/60">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={u.fullName} src={u.profileImage} size="sm" />
                          <div>
                            <p className="font-medium text-[#111827]">{u.fullName}</p>
                            <p className="text-xs text-[#64748B]">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-[#111827]">
                        {u.registrationNumber}
                      </td>
                      <td className="px-5 py-4 text-[#64748B]">{u.department || '—'}</td>
                      <td className="px-5 py-4 text-xs text-[#64748B]">
                        {u.offeringCount} offerings · {u.bookingCount} bookings
                      </td>
                      <td className="px-5 py-4 text-xs text-[#64748B]">
                        {formatDateTime(u.createdAt)}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={u.accountStatus} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          disabled={busyId === u.userId}
                          onClick={() => handleToggleStatus(u)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                            u.accountStatus === 'Active'
                              ? 'border-red-200 bg-white text-[#EF4444] hover:bg-red-50'
                              : 'border-emerald-200 bg-white text-[#16A34A] hover:bg-emerald-50'
                          }`}
                        >
                          {u.accountStatus === 'Active' ? (
                            <>
                              <UserX className="h-3.5 w-3.5" />
                              Deactivate
                            </>
                          ) : (
                            <>
                              <UserCheck className="h-3.5 w-3.5" />
                              Activate
                            </>
                          )}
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
