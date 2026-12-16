// Only imported by the standalone preview build. No credentials or HTTP requests.
import api, { setStoredToken } from './services/api';
import { dateKey } from './utils/progress';

setStoredToken('offline-demo', false);
const today = new Date();
if (!location.hash) location.hash = today.getDate() < 7 ? '/dashboard?period=30d' : '/dashboard';
const date = (n) => dateKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + n));
const stamp = (n) => date(n) + 'T10:30:00';
const user = {
  userId: 1,
  fullName: 'Ayesha Khan',
  department: 'Computer Science',
  role: 'Student',
  createdAt: stamp(-120),
  registrationNumber: 'DEMO-CS-001',
  email: 'student@example.test',
  bio: 'I teach programming and databases.'
};
const subjects = [
  'Database Systems',
  'Linear Algebra',
  'Computer Networks',
  'Programming',
  'Data Structures',
  'Calculus'
].map((subjectName, i) => ({ subjectName, subjectId: i + 1, tutorCount: 1 }));
const availability = [1, 2, 3, 4, 5].map((dayOfWeek) => ({
  availabilityId: dayOfWeek,
  dayOfWeek,
  startTime: '14:00',
  endTime: '17:00'
}));
const tutors = [
  'Omar Siddiqui',
  'Sara Mahmood',
  'Ali Hassan',
  'Zainab Malik',
  'Hamza Ahmed',
  'Fatima Noor'
].map((fullName, i) => ({
  tutorId: i + 2,
  fullName,
  department: i % 2 ? 'Mathematics' : 'Computer Science',
  memberSince: stamp(-96),
  offerings: [{ ...subjects[i], qualifications: 'Peer mentor in ' + subjects[i].subjectName }],
  availability,
  averageRating: 0,
  reviewCount: 0,
  reviews: []
}));
let offerings = [subjects[0], subjects[3]].map((subject, i) => ({
  ...subject,
  offeringId: i + 1,
  qualifications: 'Teaching assistant'
}));
let slots = availability.slice(1, 3);
const bookings = [];
function add(n, teach, peerIndex, hour, status, stars, comment, duration = 60) {
  const peer = tutors[peerIndex],
    id = bookings.length + 1;
  const time = (mins) =>
    String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0');
  const b = {
    bookingId: id,
    bookingDate: date(n),
    status,
    ...subjects[teach ? (id % 2 ? 0 : 3) : peerIndex],
    learnerId: teach ? peer.tutorId : 1,
    learnerName: teach ? peer.fullName : user.fullName,
    tutorId: teach ? 1 : peer.tutorId,
    tutorName: teach ? user.fullName : peer.fullName,
    startTime: time(hour * 60),
    endTime: time(hour * 60 + duration),
    learnerDepartment: user.department,
    tutorDepartment: user.department,
    createdAt: stamp(n - 2)
  };
  if (stars)
    Object.assign(b, {
      reviewId: id,
      reviewRating: stars,
      reviewCreatedAt: stamp(n),
      reviewComment: comment
    });
  bookings.push(b);
  return b;
}
const comments = [
  'The worked examples helped me see where my query went wrong.',
  'The step-by-step explanation made a difficult topic feel manageable.',
  'We practised a past paper together. I finally understand the tricky parts.',
  'I really liked how you asked me to explain the solution back to you.'
];
let learnerCount = 0,
  teachingCount = 0;
for (let i = 0; i < 92; i++) {
  const count =
    i < 14 ? [0, 2, 1, 0, 2, 1, 1, 0, 2, 0, 1, 1, 0, 1][i] : i % 4 === 1 || i % 7 === 0 ? 1 : 0;
  for (let j = 0; j < count; j++) {
    const teach = bookings.length % 3 !== 1;
    const rank = teach ? ++teachingCount : ++learnerCount;
    const stars =
      (!teach && rank === 1) || (teach && rank % 4 === 0)
        ? 0
        : i < 14
          ? rank === 3
            ? 4
            : 5
          : i % 3
            ? 4
            : 5;
    add(
      -i,
      teach,
      (i + j) % 6,
      j ? 14 : 8,
      'Completed',
      stars,
      comments[rank % 4],
      i % 3 ? 60 : 90
    );
  }
}
add(1, false, 0, 14, 'Accepted');
add(2, true, 1, 10, 'Accepted').subjectName = 'Programming';
add(3, false, 2, 16, 'Pending');
add(5, true, 4, 11, 'Pending');
let notifications = [
  { title: 'New tutoring request', message: 'Hamza Ahmed requested a tutoring session.' },
  { title: 'Booking accepted', message: 'Omar Siddiqui confirmed your Database Systems session.' }
].map((n, i) => ({ ...n, notificationId: i + 1, createdAt: stamp(-i), isRead: false }));

function reviews(rows) {
  return rows
    .filter((b) => b.reviewId)
    .map((b) => ({
      ...b,
      createdAt: b.reviewCreatedAt,
      rating: b.reviewRating,
      comment: b.reviewComment
    }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}
for (const t of tutors) {
  t.reviews = reviews(bookings.filter((b) => b.tutorId === t.tutorId));
  t.reviewCount = t.reviews.length;
  t.averageRating = t.reviews.reduce((v, r) => v + r.rating, 0) / (t.reviewCount || 1);
}
function respond(url, method, params, body) {
  const id = Number(url.split('/')[2]);
  if (url === '/auth/me' || url === '/auth/login') return { user, token: 'offline-demo' };
  if (url === '/notifications')
    return { notifications, unreadCount: notifications.filter((n) => !n.isRead).length };
  if (url.startsWith('/notifications/')) {
    notifications = notifications.map((n) =>
      !id || id === n.notificationId ? { ...n, isRead: true } : n
    );
    return {};
  }
  if (url === '/dashboard/public')
    return {
      statistics: {
        registeredStudents: 7,
        activeTutors: 6,
        availableSubjects: 6,
        completedSessions: bookings.filter((b) => b.status === 'Completed').length
      },
      featuredTutors: tutors.slice(0, 4),
      popularSubjects: subjects
    };
  if (url === '/bookings/my' || url === '/bookings/incoming') {
    const key = url === '/bookings/my' ? 'learnerId' : 'tutorId';
    const rows = bookings.filter(
      (b) => b[key] === 1 && (!params.status || b.status === params.status)
    );
    rows.sort((a, b) => b.bookingDate.localeCompare(a.bookingDate));
    return { bookings: rows };
  }
  if (url === '/reviews/my') {
    const mine = bookings.filter((b) => b.learnerId === 1);
    return {
      received: reviews(bookings.filter((b) => b.tutorId === 1)),
      given: reviews(mine),
      pendingToReview: mine.filter((b) => b.status === 'Completed' && !b.reviewId)
    };
  }
  if (url === '/reviews') {
    const b = bookings.find((b) => b.bookingId === body.bookingId);
    Object.assign(b, {
      reviewId: b.bookingId,
      reviewRating: body.rating,
      reviewComment: body.comment,
      reviewCreatedAt: new Date().toISOString()
    });
    return { review: reviews([b])[0] };
  }
  if (url === '/bookings') {
    const index = tutors.findIndex((t) => t.tutorId === Number(body.tutorId));
    const booking = Object.assign(add(0, false, index, 10, 'Pending'), body);
    return { booking };
  }
  if (url.startsWith('/bookings/')) {
    const b = bookings.find((b) => b.bookingId === id);
    b.status = {
      accept: 'Accepted',
      cancel: 'Cancelled',
      complete: 'Completed',
      reject: 'Rejected'
    }[url.split('/')[3]];
    return { booking: b };
  }
  if (url === '/subjects') return { subjects };
  if (url === '/tutors') {
    const result = tutors.filter(
      (t) =>
        (!params.subjectId || t.offerings.some(o => o.subjectId === Number(params.subjectId))) &&
        (!params.dayOfWeek ||
          t.availability.some((a) => a.dayOfWeek === Number(params.dayOfWeek))) &&
        (!params.minRating || t.averageRating >= Number(params.minRating)) &&
        [t.fullName, t.department, t.offerings[0].subjectName]
          .join(' ')
          .toLowerCase()
          .includes((params.search || '').toLowerCase())
    );
    result.sort((a, b) =>
      params.sortBy === 'smart_match'
        ? ((b.availability.length ? 2 : 0) + (b.averageRating*b.reviewCount+17.5)/(b.reviewCount+5)) - ((a.availability.length ? 2 : 0) + (a.averageRating*a.reviewCount+17.5)/(a.reviewCount+5))
        : params.sortBy === 'recently_added'
        ? b.tutorId - a.tutorId
        : params.sortBy === 'most_reviewed'
          ? b.reviewCount - a.reviewCount
          : b.averageRating - a.averageRating
    );
    return { tutors: result, pagination: { page: 1, totalPages: 1, totalCount: result.length } };
  }
  if (url === '/tutors/my/offerings') return { offerings };
  if (url.startsWith('/tutors/offerings')) {
    const key = Number(url.split('/')[3]) || Date.now();
    offerings = offerings.filter((o) => o.offeringId !== key);
    if (method !== 'delete')
      offerings.push({
        ...subjects.find((s) => s.subjectId === Number(body.subjectId)),
        ...body,
        offeringId: key
      });
    return {};
  }
  if (url.startsWith('/tutors/')) return { tutor: tutors.find((t) => t.tutorId === id) };
  if (url.startsWith('/availability')) {
    if (method === 'get') return { slots };
    slots = slots.filter((s) => s.availabilityId !== id);
    if (method !== 'delete') slots.push({ ...body, availabilityId: id || Date.now() });
    return {};
  }
  if (url === '/users/avatar') {
    user.profileImage = body.imageData;
    return { profileImage: user.profileImage };
  }
  if (url === '/users/profile') {
    if (method === 'put') Object.assign(user, body);
    return { profile: { ...user, offerings }, user: { ...user } };
  }
  throw new Error('This action requires the connected version of SkillSwap.');
}
api.defaults.adapter = async (config) => {
  const data = respond(
    config.url,
    config.method,
    config.params || {},
    config.data ? JSON.parse(config.data) : {}
  );
  return { config, status: 200, statusText: 'OK', headers: {}, data: { success: true, ...data } };
};
