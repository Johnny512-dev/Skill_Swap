import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Activity,
  BookMarked,
  CalendarRange,
  CheckCircle2,
  Clock,
  GraduationCap,
  Users
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import StatusBadge from '../../components/StatusBadge';
import { DashboardSkeleton } from '../../components/LoadingSkeleton';
import { formatRelativeTime, getErrorMessage } from '../../utils/formatters';

export default function AdminOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService
      .getDashboard()
      .then((res) => setData(res))
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }

  const stats = data?.statistics || {};
  const bookingsByStatus = data?.bookingsByStatus || [];
  const topSubjects = data?.topSubjects || [];
  const recentActivity = data?.recentActivity || [];

  const kpis = [
    {
      label: 'Total Students',
      value: stats.totalStudents || 0,
      sub: `${stats.registeredStudents || 0} active accounts`,
      icon: Users,
      tone: 'bg-[#EEF2FF] text-[#4F46E5]'
    },
    {
      label: 'Active Tutors',
      value: stats.activeTutors || 0,
      sub: `${stats.availableSubjects || 0} listed subjects`,
      icon: GraduationCap,
      tone: 'bg-indigo-50 text-[#6366F1]'
    },
    {
      label: 'Total Bookings',
      value: stats.totalBookings || 0,
      sub: `${stats.acceptedSessions || 0} accepted`,
      icon: CalendarRange,
      tone: 'bg-slate-100 text-[#111827]'
    },
    {
      label: 'Completed Sessions',
      value: stats.completedSessions || 0,
      sub: `${stats.totalReviews || 0} submitted reviews`,
      icon: CheckCircle2,
      tone: 'bg-emerald-50 text-[#16A34A]'
    },
    {
      label: 'Pending Requests',
      value: stats.pendingRequests || 0,
      sub: 'Awaiting tutor response',
      icon: Clock,
      tone: 'bg-amber-50 text-amber-600'
    }
  ];

  const totalBookingSum = Math.max(
    1,
    bookingsByStatus.reduce((acc, item) => acc + item.count, 0)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
            Administrator Overview
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Real-time university peer tutoring metrics and platform activity from SQL Server.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link to="/admin/subjects" className="btn-secondary">
            <BookMarked className="h-4 w-4" />
            Manage Subjects
          </Link>
          <Link to="/admin/students" className="btn-primary">
            <Users className="h-4 w-4" />
            Manage Students
          </Link>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="card p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  {item.label}
                </p>
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${item.tone}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-[#111827]">
                {item.value}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">{item.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Top Subjects & Booking Distribution */}
        <div className="space-y-6 lg:col-span-2">
          <div className="card p-6">
            <h2 className="border-b border-[#E2E8F0] pb-3.5 text-base font-semibold text-[#111827]">
              Booking Status Distribution
            </h2>
            <div className="mt-4 space-y-3">
              {bookingsByStatus.map((row) => {
                const pct = Math.round((row.count / totalBookingSum) * 100);
                return (
                  <div key={row.status} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <StatusBadge status={row.status} />
                      <span className="font-medium text-[#111827]">
                        {row.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[#4F46E5]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
              <h2 className="text-base font-semibold text-[#111827]">Top Academic Subjects</h2>
              <Link to="/admin/subjects" className="text-xs font-semibold text-[#4F46E5] hover:underline">
                View all →
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="px-6 py-3">Subject</th>
                    <th className="px-6 py-3">Tutor Offerings</th>
                    <th className="px-6 py-3">Total Bookings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {topSubjects.map((sub) => (
                    <tr key={sub.subjectId}>
                      <td className="px-6 py-3.5 font-medium text-[#111827]">{sub.subjectName}</td>
                      <td className="px-6 py-3.5 text-[#64748B]">{sub.offeringCount}</td>
                      <td className="px-6 py-3.5 text-[#64748B]">{sub.bookingCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Platform Activity Feed */}
        <div className="card p-6">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3.5">
            <Activity className="h-4.5 w-4.5 text-[#4F46E5]" />
            <h2 className="text-base font-semibold text-[#111827]">Platform Activity</h2>
          </div>

          <div className="mt-4 space-y-3.5">
            {recentActivity.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#64748B]">No recent activity recorded.</p>
            ) : (
              recentActivity.map((act) => (
                <div
                  key={act.id}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#4F46E5]">
                      {act.activityType}
                    </span>
                    <span className="text-[11px] text-[#64748B]">
                      {formatRelativeTime(act.activityAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#111827]">
                    {act.description}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
