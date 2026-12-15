// Session dates are local calendar dates. Review creation times are UTC instants.
export function dateKey(date) {
  return [
    date.getFullYear(),
    ...[date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, '0'))
  ].join('-');
}
export function asDate(key) {
  return new Date(key + 'T12:00:00');
}
export function shortDate(key) {
  return asDate(key).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
export const periods = {
  month: 'This month',
  last: 'Last month',
  '30d': 'Last 30 days',
  '7d': 'Last 7 days'
};
export function ranges(period, today = new Date()) {
  const y = today.getFullYear(),
    m = today.getMonth(),
    d = today.getDate();
  const days = (offset, start, count) =>
    Array.from({ length: count }, (_, i) => dateKey(new Date(y, m + offset, start + i, 12)));
  const length = (offset) => new Date(y, m + offset + 1, 0).getDate();
  if (period === 'month') {
    return {
      current: days(0, 1, d),
      prior: days(-1, 1, Math.min(length(-1), d)),
      comparison: 'last month'
    };
  }
  if (period === 'last') {
    return {
      current: days(-1, 1, length(-1)),
      prior: days(-2, 1, length(-2)),
      comparison: 'month before'
    };
  }
  const n = period === '7d' ? 7 : 30;
  return {
    current: days(0, d - n + 1, n),
    prior: days(0, d - 2 * n + 1, n),
    comparison: 'prior ' + n + ' days'
  };
}

function minutes(time) {
  const [h, m] = time.split(':').map(Number);
  return 60 * h + m;
}

export function getActivity(learner, tutor) {
  const sessions = [],
    reviews = [],
    upcoming = [];
  let pendingReviews = 0;
  for (const [role, rows] of [
    ['Learning', learner],
    ['Teaching', tutor]
  ]) {
    for (const row of rows) {
      const peer = role === 'Teaching' ? row.learnerName : row.tutorName;
      if (row.status === 'Pending' || row.status === 'Accepted') {
        upcoming.push({ ...row, role, peer });
      }
      if (row.status !== 'Completed') continue;
      sessions.push({
        date: row.bookingDate,
        role,
        subject: row.subjectName,
        minutes: minutes(row.endTime) - minutes(row.startTime)
      });
      if (row.reviewId && row.reviewCreatedAt) {
        reviews.push({
          id: row.reviewId,
          date: dateKey(new Date(row.reviewCreatedAt)),
          createdAt: row.reviewCreatedAt,
          rating: Number(row.reviewRating),
          comment: row.reviewComment,
          subject: row.subjectName,
          peer,
          image: role === 'Teaching' ? row.learnerProfileImage : row.tutorProfileImage,
          received: role === 'Teaching'
        });
      } else if (role === 'Learning' && !row.reviewId) pendingReviews++;
    }
  }
  reviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  upcoming.sort((a, b) => (a.bookingDate + a.startTime).localeCompare(b.bookingDate + b.startTime));
  return { sessions, reviews, upcoming, pendingReviews };
}

export function summarize(activity, dates) {
  const buckets = new Map(
    dates.map((date) => [
      date,
      { date, sessions: 0, minutes: 0, reviews: 0, stars: 0, given: 0, givenStars: 0 }
    ])
  );
  const subjects = new Map();
  let teaching = 0;
  for (const session of activity.sessions) {
    const day = buckets.get(session.date);
    if (!day) continue;
    day.sessions++;
    day.minutes += session.minutes;
    if (session.role === 'Teaching') teaching++;
    subjects.set(session.subject, (subjects.get(session.subject) || 0) + 1);
  }
  const feedback = activity.reviews.filter((r) => buckets.has(r.date));
  for (const review of feedback) {
    const day = buckets.get(review.date);
    if (!review.received) {
      day.given++;
      day.givenStars += review.rating;
      continue;
    }
    day.reviews++;
    day.stars += review.rating;
  }
  let sessions = 0,
    minutes = 0,
    reviews = 0,
    stars = 0,
    given = 0,
    givenStars = 0;
  const daily = [...buckets.values()];
  const series = daily.map((day) => {
    sessions += day.sessions;
    minutes += day.minutes;
    reviews += day.reviews;
    stars += day.stars;
    given += day.given;
    givenStars += day.givenStars;
    return {
      date: day.date,
      sessions,
      hours: minutes / 60,
      given,
      givenRating: given ? givenStars / given : null,
      reviews,
      rating: reviews ? stars / reviews : null
    };
  });
  return {
    series,
    daily,
    total: series.at(-1),
    feedback,
    teaching,
    subjects: [...subjects].sort((a, b) => b[1] - a[1])
  };
}

export function compareActivity(activity, period, today) {
  const { current, prior, comparison } = ranges(period, today);
  return { current: summarize(activity, current), prior: summarize(activity, prior), comparison };
}
