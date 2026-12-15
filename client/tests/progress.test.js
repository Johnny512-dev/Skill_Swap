import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ranges, compareActivity, getActivity, asDate } from '../src/utils/progress.js';

test('month-to-date compares equal days where possible and clamps February', () => {
  const { current, prior } = ranges('month', asDate('2024-03-31'));
  assert.equal(current.length, 31);
  assert.equal(prior.length, 29);
  assert.equal(prior.at(-1), '2024-02-29');
  const first = ranges('month', asDate('2026-01-01'));
  assert.deepEqual(first.prior, ['2025-12-01']);
  assert.deepEqual(first.current, ['2026-01-01']);
});
test('last month and rolling periods across New Year', () => {
  const today = asDate('2026-01-04');
  const last = ranges('last', today);
  assert.equal(last.current[0], '2025-12-01');
  assert.equal(last.current.at(-1), '2025-12-31');
  assert.equal(last.prior.at(-1), '2025-11-30');
  for (const n of [7, 30]) {
    const { current, prior } = ranges(n + 'd', today);
    assert.equal(current.at(-1), '2026-01-04');
    assert.equal(new Set([...current, ...prior]).size, n * 2);
  }
});
const row = {
  bookingDate: '2026-05-03',
  status: 'Completed',
  startTime: '08:30',
  endTime: '10:00',
  subjectName: 'Programming'
};
const reviewed = { ...row, reviewId: 10, reviewRating: 5, reviewCreatedAt: '2026-05-04T12:30:00' };
test('both roles contribute time, only learner feedback counts towards tutor ratings', () => {
  const data = getActivity(
    [row, { ...reviewed, reviewRating: 1 }, { ...row, status: 'Cancelled' }],
    [
      reviewed,
      { ...reviewed, reviewId: 11, reviewRating: 4 },
      { ...row, status: 'Accepted' },
      { ...row, status: 'Pending' }
    ]
  );
  const { current, prior } = compareActivity(data, 'month', asDate('2026-05-14'));
  assert.deepEqual(current.total, {
    date: '2026-05-14',
    sessions: 4,
    hours: 6,
    reviews: 2,
    rating: 4.5,
    given: 1,
    givenRating: 1
  });
  assert.equal(current.teaching, 2);
  assert.deepEqual(current.subjects, [['Programming', 4]]);
  assert.equal(current.series[2].rating, null);
  assert.equal(current.feedback.length, 3);
  assert.equal(prior.total.rating, null);
  assert.equal(data.pendingReviews, 1);
  assert.equal(data.upcoming.length, 2);
});
test('a review posted the next month counts by its own date', () => {
  const { current, prior } = compareActivity(
    getActivity([], [{ ...reviewed, bookingDate: '2026-04-06' }]),
    'month',
    asDate('2026-05-08')
  );
  assert.equal(current.total.sessions, 0);
  assert.equal(current.total.rating, 5);
  assert.equal(prior.total.sessions, 1);
  assert.equal(prior.total.reviews, 0);
});
test('empty history has no invented rating and zero hours', () => {
  const { current } = compareActivity(getActivity([], []), '7d', asDate('2026-12-14'));
  assert.equal(current.total.rating, null);
  assert.equal(current.total.hours, 0);
});
