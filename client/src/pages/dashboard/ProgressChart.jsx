import { useState, useId } from 'react';
import {
  CalendarCheck2,
  Clock3,
  MessageSquareText,
  Star,
  TrendingUp,
  TrendingDown,
  ChevronDown
} from 'lucide-react';
import { shortDate } from '../../utils/progress';

const metrics = {
  sessions: ['Sessions', 'Completed sessions', CalendarCheck2, '#6356ed'],
  hours: ['Hours', 'Session hours', Clock3, '#078f87'],
  reviews: ['Reviews', 'Reviews received', MessageSquareText, '#337be9'],
  rating: ['Rating', 'Tutor rating', Star, '#df8613']
};
const chartOptions = {
  ...metrics,
  reviews: ['Reviews received', 'Reviews received'],
  rating: ['Tutor rating', 'Tutor rating'],
  given: ['Reviews given', 'Reviews given'],
  givenRating: ['Rating given', 'Rating given']
};
function display(n, metric) {
  if (n == null) return '—';
  return metric === 'rating' || metric === 'givenRating' ? n.toFixed(1) : String(+n.toFixed(2));
}
function curve(points) {
  // Horizontal tangents avoid overshooting the measured range between samples.
  return points
    .map(([x, y], i) => {
      if (!i) return 'M' + x + ',' + y;
      const [px, py] = points[i - 1];
      const mid = (x + px) / 2;
      return 'C' + [mid, py, mid, y, x, y].join(' ');
    })
    .join(' ');
}

function Sparkline({ daily, metric }) {
  const id = useId();
  const values = daily
    .map((d) =>
      metric === 'rating'
        ? d.reviews
          ? d.stars / d.reviews
          : null
        : metric === 'hours'
          ? d.minutes / 60
          : d[metric]
    )
    .filter((n) => n != null);
  if (values.length < 2 || !values.some(Boolean)) return null;
  const max = Math.max(...values);
  const pts = values.map((v, i) => [(i * 96) / (values.length - 1), 31 - (v / max) * 25]);
  const path = curve(pts);
  return (
    <svg className="spark" viewBox="0 0 96 36" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".24" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path + ' L96 36H0Z'} fill={'url(#' + id + ')'} />
      <path d={path} stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Metrics({ report, metric, select }) {
  return (
    <div className="stat-grid">
      {Object.entries(metrics).map(([key, [, label, Icon, color]]) => {
        const value = report.current.total[key],
          previous = report.prior.total[key];
        const diff =
          value == null || previous == null
            ? null
            : Number((value - previous).toFixed(key === 'rating' ? 1 : 2));
        const Trend = diff > 0 ? TrendingUp : TrendingDown;
        return (
          <button
            className="glass stat"
            key={key}
            style={{ '--tone': color }}
            aria-pressed={key === metric}
            onClick={() => select(key)}
            aria-label={'Chart ' + label.toLowerCase() + ', ' + display(value, key)}
          >
            <span className="stat-name">
              <span>
                <Icon size={18} />
              </span>
              {label}
            </span>
            <span className="stat-figure">
              <b>
                {display(value, key)}
                {key === 'rating' && <small> / 5</small>}
              </b>
              <Sparkline daily={report.current.daily} metric={key} />
            </span>
            <span className="comparison">
              {diff == null ? (
                value == null ? (
                  'No ratings received'
                ) : (
                  'No prior rating'
                )
              ) : (
                <>
                  <strong className={diff === 0 ? '' : diff > 0 ? 'gain' : 'loss'}>
                    {diff !== 0 && <Trend size={14} />}
                    {diff > 0 ? '+' : ''}
                    {display(diff, key)}
                  </strong>{' '}
                  vs {report.comparison}
                </>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function samples(series, count) {
  return Array.from(
    { length: count },
    (_, i) => series[count === 1 ? 0 : Math.round((i * (series.length - 1)) / (count - 1))]
  );
}
function rangeLabel(series) {
  const first = shortDate(series[0].date);
  return series.length === 1 ? first : first + ' – ' + shortDate(series.at(-1).date);
}
export default function ProgressChart({ report, metric, select }) {
  const [focus, setFocus] = useState(null);
  const [name, label] = chartOptions[metric];
  const isRating = metric === 'rating' || metric === 'givenRating';
  const isGiven = metric === 'given' || metric === 'givenRating';
  const count = Math.min(11, report.current.series.length, report.prior.series.length);
  const rows = [report.current, report.prior].map((r) => samples(r.series, count));
  const peak = Math.max(...rows.flat().map((p) => p[metric] ?? 0));
  const step = isRating
    ? 1
    : Math.max(
        metric === 'hours' ? 0.25 : 1,
        Math.ceil((peak / 4) * (metric === 'hours' ? 4 : 1)) / (metric === 'hours' ? 4 : 1)
      );
  const ticks = isRating ? 5 : 4;
  const top = step * ticks;
  const x = (i) => (count === 1 ? 50 : (i / (count - 1)) * 100);
  const y = (n) => 100 - (n / top) * 100;
  const legend = [rangeLabel(report.current.series), rangeLabel(report.prior.series)];
  const index = focus == null ? null : Math.min(focus, count - 1);
  return (
    <section className="glass panel chart">
      <div className="panel-head">
        <h2>Activity trend</h2>
        <label className="picker">
          <select aria-label="Chart metric" value={metric} onChange={(e) => select(e.target.value)}>
            {Object.entries(chartOptions).map(([k, [text]]) => (
              <option value={k} key={k}>
                {text}
              </option>
            ))}
          </select>
          <ChevronDown size={14} />
        </label>
      </div>
      <div className="chart-legend">
        {legend.map((text, i) => (
          <span key={i}>
            <i />
            {text}
          </span>
        ))}
      </div>
      {peak === 0 ? (
        <div className="quiet">
          <p>No {isRating ? 'ratings' : name.toLowerCase()} in either period.</p>
          <small>
            {isGiven
              ? 'Leave a review after completing a session as a learner.'
              : metric === 'reviews' || isRating
                ? 'Feedback from your learners will appear here.'
                : 'Your chart updates when a session is marked complete.'}
          </small>
        </div>
      ) : (
        <div
          className="plot"
          onPointerLeave={() => setFocus(null)}
          role="group"
          aria-label={label + ' by date'}
        >
          {Array.from({ length: ticks + 1 }, (_, i) => (
            <div key={i} className="grid-line" style={{ top: y(i * step) + '%' }}>
              <span>{i * step}</span>
            </div>
          ))}
          <svg viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="area" x2="0" y2="1">
                <stop stopColor="#6d58ff" stopOpacity=".26" />
                <stop offset="1" stopColor="#7c66fc" stopOpacity=".01" />
              </linearGradient>
            </defs>
            {[1, 0].map((r) => {
              const pts = rows[r]
                .map((p, i) => (p[metric] == null ? null : [x(i) * 6, y(p[metric]) * 2]))
                .filter(Boolean);
              if (!pts.length) return null;
              const path = curve(pts);
              return (
                <g key={r}>
                  {!r && <path fill="url(#area)" d={path + ' V200 H' + pts[0][0] + 'Z'} />}
                  <path
                    d={path}
                    fill="none"
                    stroke={r ? '#969aca' : '#6250ec'}
                    vectorEffect="non-scaling-stroke"
                    strokeWidth={r ? 2.2 : 3}
                    strokeLinecap="round"
                    strokeDasharray={r ? '5 6' : undefined}
                  />
                </g>
              );
            })}
          </svg>
          {rows[0].map((p, i) => {
            const other = rows[1][i];
            const desc = [p, other].map(
              (d) => shortDate(d.date) + ' · ' + display(d[metric], metric)
            );
            return (
              <div className="point-col" key={i} style={{ left: x(i) + '%' }}>
                {[other, p].map(
                  (d, r) =>
                    d[metric] != null && (
                      <i
                        key={r}
                        style={{ top: y(d[metric]) + '%' }}
                        className={
                          'dot ' +
                          (!r ? 'prior ' : '') +
                          (index === i ||
                          count === 1 ||
                          (!r && (i === count - 1 || rows[1][i - 1]?.[metric] == null))
                            ? 'lit'
                            : '')
                        }
                      />
                    )
                )}
                {((i % (count > 6 ? 2 : 1) === 0 && i !== count - 2) ||
                  i === count - 1 ||
                  i === 0) && (
                  <span className={'tick ' + (i % 4 !== 0 && i !== count - 1 ? 'minor' : '')}>
                    {shortDate(p.date)}
                  </span>
                )}
                <button
                  aria-label={desc.join(' compared with ')}
                  style={{
                    width: count === 1 ? '36px' : 'min(62px, ' + 100 / (count - 1) + 'cqw)'
                  }}
                  onFocus={() => setFocus(i)}
                  onBlur={() => setFocus(null)}
                  onPointerEnter={() => setFocus(i)}
                  onClick={() => setFocus(i)}
                />
                {index === i && (
                  <div className="readout" style={{ transform: 'translateX(-' + x(i) + '%)' }}>
                    {desc.map((s, j) => (
                      <div key={j}>{s}</div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {peak > 0 && (
        <p className="axis-caption">
          {isRating
            ? 'Running average of ratings ' + (isGiven ? 'given' : 'received')
            : 'Cumulative ' + label.toLowerCase()}{' '}
          · {count === 1 ? 'One day per period' : 'Hover or tap a point for details'}
        </p>
      )}
    </section>
  );
}
