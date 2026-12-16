import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight,
  ChevronRight,
  Clock3,
  CalendarDays,
  ChevronDown,
  CalendarPlus,
  MessageSquareText,
  Inbox,
  PenLine, Sparkles, Layers, ListTodo, Video
} from 'lucide-react';
import { bookingService } from '../../services/bookingService';
import { DashboardSkeleton } from '../../components/LoadingSkeleton';
import Avatar from '../../components/Avatar';
import StarRating from '../../components/StarRating';
import { formatTime12h } from '../../utils/formatters';
import { getActivity, compareActivity, shortDate, asDate, periods } from '../../utils/progress';
import ProgressChart, { Metrics } from './ProgressChart';

function ViewAll({ to, label }) {
  return (
    <Link className="see-all" to={to} aria-label={'View all ' + label}>
      View all <ChevronRight size={14} />
    </Link>
  );
}

function Schedule({ activity }) {
  const now = new Date();
  const sessions = activity.upcoming.filter((b) => new Date(b.bookingDate + 'T' + b.endTime.slice(0,5) + ':00+05:00') > now);
  const requests = activity.upcoming.filter(
    (b) => b.role === 'Teaching' && b.status === 'Pending'
  ).length;
  return (
    <section className="glass panel schedule">
      <div className="panel-head">
        <h2>Upcoming sessions</h2>
        <ViewAll to="/dashboard/bookings" label="bookings" />
      </div>
      {sessions.length ? (
        <div className="session-list">
          {sessions.slice(0, 3).map((b, i) => {
            const date = asDate(b.bookingDate);
            return (
              <Link
                className="session"
                key={b.bookingId}
                to={'/dashboard/bookings?booking=' + b.bookingId}
              >
                <div className={'date-tile tile-' + i}>
                  {date.toLocaleDateString('en-US', { month: 'short' })}
                  <b>{date.getDate()}</b>
                </div>
                <div className="min-w-0">
                  <h3 className="truncate">{b.subjectName}</h3>
                  <p className="truncate">
                    {b.role} with {b.peer}
                  </p>
                  <small>
                    <Clock3 size={12} />
                    {formatTime12h(b.startTime)} – {formatTime12h(b.endTime)}
                  </small>
                </div>
                {b.status === 'Pending' ? (
                  <span className="pending-tag">Pending</span>
                ) : (
                  <ChevronRight size={16} />
                )}
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="quiet">
          <CalendarPlus />
          <p>No upcoming sessions</p>
          <Link to="/dashboard/tutors">Find a tutor</Link>
        </div>
      )}
      <Link className="action-row" to="/dashboard/bookings?status=Pending">
        <Inbox size={17} />
        {requests
          ? requests + ' incoming request' + (requests === 1 ? '' : 's')
          : 'Pending requests (' +
            activity.upcoming.filter((b) => b.status === 'Pending').length +
            ')'}
        <ArrowUpRight size={16} />
      </Link>
    </section>
  );
}

function Feedback({ summary, pending, period, metric }) {
  const [chosen, setChosen] = useState(null);
  const givenChart = metric === 'given' || metric === 'givenRating';
  const received =
    chosen ??
    (!givenChart &&
      (metric === 'reviews' ||
        metric === 'rating' ||
        summary.feedback.some((r) => r.received) ||
        !summary.feedback.length));
  const list = summary.feedback.filter((r) => r.received === received);
  return (
    <section className="glass panel feedback">
      <div className="panel-head">
        <h2>Recent reviews</h2>
        <ViewAll
          to={'/dashboard/reviews?tab=' + (received ? 'received' : 'given') + '&period=' + period}
          label="reviews"
        />
      </div>
      <div className="switch">
        {[true, false].map((val) => (
          <button key={String(val)} aria-pressed={val === received} onClick={() => setChosen(val)}>
            {val ? 'Received' : 'Given'} (
            {summary.feedback.filter((r) => r.received === val).length})
          </button>
        ))}
      </div>
      {list.length ? (
        list.slice(0, 2).map((r) => (
          <article key={r.id} className="review-line">
            <Avatar name={r.peer} src={r.image} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap justify-between items-center gap-1">
                <h3>{r.peer}</h3>
                <span aria-label={r.rating + ' stars'}>
                  <StarRating rating={r.rating} size={14} />
                </span>
              </div>
              <small>
                {r.subject} · {shortDate(r.date)}
              </small>
              {r.comment && <p className="line-clamp-2">{r.comment}</p>}
            </div>
          </article>
        ))
      ) : (
        <div className="quiet">
          <MessageSquareText />
          <p>No reviews {received ? 'received' : 'given'} in this period.</p>
        </div>
      )}
      {pending > 0 && (
        <Link className="action-row" to="/dashboard/reviews?tab=pending">
          <PenLine size={16} />
          {pending} {pending === 1 ? 'session' : 'sessions'} to review
          <ArrowUpRight size={16} />
        </Link>
      )}
    </section>
  );
}

function Breakdown({ summary }) {
  const count = summary.total.sessions;
  const learned = count - summary.teaching;
  return (
    <section className="glass panel breakdown">
      <div className="panel-head">
        <h2>Session breakdown</h2>
      </div>
      {count ? (
        <>
          <div className="donut-info">
            <div className="donut">
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r="42" stroke="#20bba9" />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  stroke="#6656ed"
                  pathLength="100"
                  strokeDasharray={(learned / count) * 100 + ' 100'}
                />
              </svg>
              <b>{count}</b>
              <small>Total</small>
            </div>
            <div className="flex-1 space-y-3">
              <p>
                <i />
                Learning <b>{learned}</b>
              </p>
              <p>
                <i />
                Teaching <b>{summary.teaching}</b>
              </p>
            </div>
          </div>
          <h3>Top subjects</h3>
          {summary.subjects.slice(0, 3).map(([subject, n]) => (
            <div key={subject} className="subject-bar">
              <p>
                {subject} <b>{n}</b>
              </p>
              <div>
                <span style={{ width: (100 * n) / count + '%' }} />
              </div>
            </div>
          ))}
        </>
      ) : (
        <div className="quiet">Complete a session to see your learning and teaching totals.</div>
      )}
    </section>
  );
}

export default function StudentOverviewPage() {
  const [search, setSearch] = useSearchParams();
  const period = Object.hasOwn(periods, search.get('period')) ? search.get('period') : 'month';
  const [metric, select] = useState('sessions');
  const [activity, setActivity] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let live = true;
    setFailed(false);
    Promise.all([bookingService.getMyBookings(), bookingService.getIncomingBookings()])
      .then(([my, incoming]) => {
        if (live) setActivity(getActivity(my.bookings, incoming.bookings));
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [attempt]);

  if (failed)
    return (
      <div className="card p-8 text-center" role="alert">
        <p>Couldn’t load your activity. Check your connection and try again.</p>
        <button className="btn-primary mt-4" onClick={() => retry((n) => n + 1)}>
          Try again
        </button>
      </div>
    );
  if (!activity) return <DashboardSkeleton />;
  const report = compareActivity(activity, period);
  return (
    <div className="overview">
      <section className="workspace-welcome">
        <div><span className="workspace-eyebrow">YOUR LEARNING SPACE</span><h2>Make today a learning day.</h2><p>Connect with peers, build your knowledge and keep your goals on track.</p><Link className="btn-primary" to="/dashboard/ai"><Sparkles size={17}/> Explore AI study coach <ArrowUpRight size={16}/></Link></div>
        <div className="workspace-graphic" aria-hidden="true"><span>01</span><Layers size={56}/><span>LEARN / SHARE / GROW</span></div>
      </section>
      <section className="workspace-shortcuts" aria-label="Quick actions">{[[ListTodo,'Study planner','Plan your next step','planner'],[Layers,'Flashcards','Practice active recall','flashcards'],[Video,'Study sessions','Meet your peers','sessions']].map(([Icon,title,desc,path])=><Link key={path} to={'/dashboard/'+path} className="workspace-shortcut"><span className="shortcut-icon"><Icon size={20}/></span><span className="min-w-0"><strong>{title}</strong><small>{desc}</small></span><ChevronRight size={16}/></Link>)}</section>
      <div className="period-row">
        <h2>My progress</h2>
        <label className="picker period">
          <CalendarDays size={16} />
          <select
            aria-label="Progress period"
            value={period}
            onChange={(e) => setSearch({ period: e.target.value }, { replace: true })}
          >
            {Object.entries(periods).map(([k, text]) => (
              <option key={k} value={k}>
                {text}
              </option>
            ))}
          </select>
          <ChevronDown size={15} />
        </label>
      </div>
      <Metrics report={report} metric={metric} select={select} />
      <div className="overview-layout">
        <ProgressChart key={period + metric} report={report} metric={metric} select={select} />
        <Schedule activity={activity} />
        <Feedback
          key={metric}
          metric={metric}
          summary={report.current}
          pending={activity.pendingReviews}
          period={period}
        />
        <Breakdown summary={report.current} />
      </div>
    </div>
  );
}
