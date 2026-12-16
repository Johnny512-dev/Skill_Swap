import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { RotateCcw, Search, SlidersHorizontal, Users } from 'lucide-react';
import { tutorService } from '../../services/tutorService';
import { subjectService } from '../../services/subjectService';
import { useAuth } from '../../context/AuthContext';
import { useDebounce } from '../../hooks/useDebounce';
import { WEEKDAYS } from '../../utils/constants';
import TutorCard from '../../components/TutorCard';
import { CardSkeleton } from '../../components/LoadingSkeleton';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';
import BookingModal from '../../components/BookingModal';

export default function FindTutorsPage({ insideDashboard = false }) {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [subjectId, setSubjectId] = useState(searchParams.get('subjectId') || '');
  const [dayOfWeek, setDayOfWeek] = useState(searchParams.get('dayOfWeek') || '');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'smart_match');
  const [page, setPage] = useState(Math.max(1, Math.min(100000, Math.floor(Number(searchParams.get('page')) || 1))));

  const debouncedSearch = useDebounce(search, 300);

  const [subjects, setSubjects] = useState([]);
  const [tutors, setTutors] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalCount: 0 });
  const [loading, setLoading] = useState(true);
  const [selectedTutor, setSelectedTutor] = useState(null);
  const [error, setError] = useState('');
  const sequence = useRef(0);
  const savedKey = `skillswap:saved:${user?.userId || 'guest'}`;
  const [saved, setSaved] = useState([]);
  useEffect(() => { try { const data = JSON.parse(localStorage.getItem(savedKey) || '[]'); setSaved(Array.isArray(data) ? data : []); } catch { setSaved([]); } }, [savedKey]);
  const toggleSaved = tutor => { const next = saved.some(t => t.tutorId === tutor.tutorId) ? saved.filter(t => t.tutorId !== tutor.tutorId) : [...saved, { tutorId: tutor.tutorId, fullName: tutor.fullName }]; setSaved(next); try { localStorage.setItem(savedKey, JSON.stringify(next)); } catch {} };

  useEffect(() => {
    subjectService
      .getSubjects()
      .then((res) => setSubjects(res.subjects || []))
      .catch(() => setSubjects([]));
  }, []);

  const fetchTutors = useCallback(async () => {
    const request = ++sequence.current;
    setLoading(true);
    setError('');
    try {
      const res = await tutorService.searchTutors({
        search: debouncedSearch || undefined,
        subjectId: subjectId || undefined,
        dayOfWeek: dayOfWeek !== '' ? dayOfWeek : undefined,
        minRating: minRating || undefined,
        sortBy,
        page,
        pageSize: 9
      });
      if (request !== sequence.current) return;
      setTutors(res.tutors || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, totalCount: 0 });
    } catch {
      if (request === sequence.current) { setTutors([]); setError('Could not load tutors. Check your connection and try again.'); }
    } finally {
      if (request === sequence.current) setLoading(false);
    }
  }, [debouncedSearch, subjectId, dayOfWeek, minRating, sortBy, page]);

  useEffect(() => {
    fetchTutors();
    return () => { sequence.current++; };
  }, [fetchTutors]);

  // Keep URL query params cleanly synced for bookmarking / sharing
  useEffect(() => {
    const nextParams = {};
    if (debouncedSearch) nextParams.search = debouncedSearch;
    if (subjectId) nextParams.subjectId = subjectId;
    if (dayOfWeek !== '') nextParams.dayOfWeek = dayOfWeek;
    if (minRating) nextParams.minRating = minRating;
    if (sortBy !== 'smart_match') nextParams.sortBy = sortBy;
    if (page > 1) nextParams.page = String(page);
    setSearchParams(nextParams, { replace: true });
  }, [debouncedSearch, subjectId, dayOfWeek, minRating, sortBy, page, setSearchParams]);

  const handleResetFilters = () => {
    setSearch('');
    setSubjectId('');
    setDayOfWeek('');
    setMinRating('');
    setSortBy('smart_match');
    setPage(1);
  };

  const hasActiveFilters = Boolean(search || subjectId || dayOfWeek !== '' || minRating || sortBy !== 'smart_match');

  const containerClass = insideDashboard
    ? 'space-y-6'
    : 'mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6';

  return (
    <div className={containerClass}>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Find a Peer Tutor</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Browse student tutors by subject, weekly availability, and peer ratings.
          </p>
        </div>
        {!loading && (
          <p className="text-sm font-medium text-[#64748B]">
            Showing <span className="text-[#111827]">{tutors.length}</span> of{' '}
            <span className="text-[#111827]">{pagination.totalCount}</span> tutors
          </p>
        )}
      </div>

      <section className="smart-banner">
        <div><span className="smart-eyebrow">DISCOVER YOUR STUDY PARTNER</span><h2>Learn better, together.</h2><p>Smart match prioritizes published availability and review confidence. Pick your subject and preferred day for a more relevant shortlist.</p></div>
        <button type="button" className="btn-secondary" onClick={() => { setSortBy('smart_match'); setDayOfWeek(String(new Date(Date.now()+300*60000).getUTCDay())); setPage(1); }}>Find tutors with today’s schedule</button>
      </section>
      {saved.length > 0 && <section className="card p-4"><h2 className="font-semibold mb-2">Saved tutors ({saved.length})</h2><div className="flex flex-wrap gap-2">{saved.map(t => <span key={t.tutorId} className="smart-chip"><Link to={`/tutors/${t.tutorId}`}>{t.fullName}</Link> <button type="button" aria-label={`Remove ${t.fullName} from saved tutors`} onClick={() => toggleSaved(t)}>×</button></span>)}</div></section>}
      {/* Search & Filters Card */}
      <div className="card p-4 sm:p-5">
        <div className="tutor-filters grid gap-3.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              maxLength={150}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              aria-label="Search tutors and subjects" placeholder="Search tutors or subjects"
              className="input-field pl-10"
            />
          </div>

          <div>
            <select
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setPage(1);
              }}
              className="input-field"
              aria-label="Filter by subject"
            >
              <option value="">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.subjectId} value={s.subjectId}>
                  {s.subjectName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={dayOfWeek}
              onChange={(e) => {
                setDayOfWeek(e.target.value);
                setPage(1);
              }}
              className="input-field"
              aria-label="Filter by weekday availability"
            >
              <option value="">Any Day</option>
              {WEEKDAYS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={minRating}
              onChange={(e) => {
                setMinRating(e.target.value);
                setPage(1);
              }}
              className="input-field"
              aria-label="Filter by minimum rating"
            >
              <option value="">Rating</option>
              <option value="4.5">4.5+</option>
              <option value="4">4.0+</option>
              <option value="3">3.0+</option>
            </select>
          </div>

          <div>
            <div className="relative">
              <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                className="input-field pl-8"
                aria-label="Sort tutors"
              >
                <option value="smart_match">Smart match</option>
                <option value="highest_rated">Highest Rated</option>
                <option value="most_reviewed">Most Reviewed</option>
                <option value="recently_added">Recently Added</option>
              </select>
            </div>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="mt-3 flex items-center justify-end border-t border-[#E2E8F0] pt-3">
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4F46E5] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset all filters
            </button>
          </div>
        )}
      </div>

      {/* Results Grid */}
      {loading ? (
        <CardSkeleton count={6} />
      ) : error ? (
        <EmptyState title="Connection problem" description={error} action={<button className="btn-primary" onClick={fetchTutors}>Try again</button>} />
      ) : tutors.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching tutors found"
          description="Try broadening your search keywords, changing the selected subject, or clearing the day/rating filters."
          action={
            hasActiveFilters && (
              <button type="button" onClick={handleResetFilters} className="btn-secondary">
                Clear Filters
              </button>
            )
          }
        />
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {tutors.map((tutor) => (
              <TutorCard
                key={tutor.tutorId}
                tutor={tutor}
                saved={saved.some(t => t.tutorId === tutor.tutorId)}
                onToggleSaved={() => toggleSaved(tutor)}
                currentUserId={user?.userId}
                onBookSession={(t) => setSelectedTutor(t)}
              />
            ))}
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalCount={pagination.totalCount}
            onPageChange={(nextPage) => setPage(nextPage)}
          />
        </>
      )}

      <BookingModal
        isOpen={Boolean(selectedTutor)}
        onClose={() => setSelectedTutor(null)}
        tutor={selectedTutor}
      />
    </div>
  );
}
