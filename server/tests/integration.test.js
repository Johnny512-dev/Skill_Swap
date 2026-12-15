/**
 * End-to-End Backend API Integration Tests (against live Microsoft SQL Server SkillSwapDB)
 * Covers all 16 scenarios from Recommendation 8, plus concurrency/race-condition testing.
 */
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../app');
const { getPool, closePool } = require('../config/db');

function nextDateForWeekday(targetDow, weeksAhead = 2) {
  const now = new Date();
  const currentDow = now.getDay();
  const diff = (targetDow - currentDow + 7) % 7 + weeksAhead * 7;
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const d = String(target.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function runTests() {
  let server;
  let baseUrl;

  async function api(path, { method = 'GET', token = null, body = null } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json();
    return { status: res.status, data };
  }

  try {
    await getPool();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api`;

    console.log(`\nRunning SkillSwap API integration tests against ${baseUrl}...\n`);

    const uniqueSuffix = Date.now();
    const testStudentEmail = `test.student.${uniqueSuffix}@skillswap.edu`;
    const testStudentReg = `TST-${uniqueSuffix}`;

    // Health Check
    const health = await api('/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.database, 'connected');
    console.log('✔ 0. Health check & SQL Server connection');

    // 1. Student Registration
    const reg1 = await api('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Zara Test Student',
        email: testStudentEmail,
        registrationNumber: testStudentReg,
        password: 'Password123!',
        confirmPassword: 'Password123!',
        department: 'Computer Science'
      }
    });
    assert.equal(reg1.status, 201);
    assert.ok(reg1.data.token);
    assert.equal(reg1.data.user.role, 'Student');
    const studentToken = reg1.data.token;
    const studentId = reg1.data.user.userId;
    console.log('✔ 1. Student registration');

    // 2. Duplicate Email & Registration Number Prevention
    const dupEmail = await api('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Duplicate Email',
        email: testStudentEmail,
        registrationNumber: `OTHER-${uniqueSuffix}`,
        password: 'Password123!',
        confirmPassword: 'Password123!'
      }
    });
    assert.equal(dupEmail.status, 409);

    const dupReg = await api('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Duplicate Reg',
        email: `other.${uniqueSuffix}@skillswap.edu`,
        registrationNumber: testStudentReg,
        password: 'Password123!',
        confirmPassword: 'Password123!'
      }
    });
    assert.equal(dupReg.status, 409);
    console.log('✔ 2. Duplicate email and registration number prevention');

    // 3. Login & /auth/me
    const badLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: testStudentEmail, password: 'WrongPassword' }
    });
    assert.equal(badLogin.status, 401);

    const goodLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: testStudentEmail, password: 'Password123!', rememberMe: true }
    });
    assert.equal(goodLogin.status, 200);
    assert.ok(goodLogin.data.token);

    const meRes = await api('/auth/me', { token: studentToken });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.user.email, testStudentEmail.toLowerCase());
    console.log('✔ 3. Login & session token verification');

    // 4. Protected Dashboard
    const unauthDash = await api('/dashboard/student');
    assert.equal(unauthDash.status, 401);

    const authDash = await api('/dashboard/student', { token: studentToken });
    assert.equal(authDash.status, 200);
    assert.ok(authDash.data.summary);
    console.log('✔ 4. Protected student dashboard');

    // 5. Adding Tutor Offerings & Availability
    const subjectsRes = await api('/subjects');
    assert.equal(subjectsRes.status, 200);
    assert.ok(subjectsRes.data.subjects.length >= 7);
    const progSubject = subjectsRes.data.subjects.find((s) => s.subjectName === 'Programming');

    const offRes = await api('/tutors/offerings', {
      method: 'POST',
      token: studentToken,
      body: {
        subjectId: progSubject.subjectId,
        qualifications: 'CGPA 3.9 | Grade A',
        experience: '1 year peer mentor',
        description: 'JavaScript and algorithms help',
        teachingPreferences: '1-on-1 Library'
      }
    });
    assert.equal(offRes.status, 201);
    const offeringId = offRes.data.offering.offeringId;

    // Duplicate subject offering prevented
    const dupOff = await api('/tutors/offerings', {
      method: 'POST',
      token: studentToken,
      body: { subjectId: progSubject.subjectId }
    });
    assert.equal(dupOff.status, 409);

    // Add availability on Wednesday (day 3) 10:00 - 12:00
    const availRes = await api('/availability', {
      method: 'POST',
      token: studentToken,
      body: { dayOfWeek: 3, startTime: '10:00', endTime: '12:00' }
    });
    assert.equal(availRes.status, 201);
    const availId = availRes.data.slot.availabilityId;

    // Overlapping availability prevented
    const overlapAvail = await api('/availability', {
      method: 'POST',
      token: studentToken,
      body: { dayOfWeek: 3, startTime: '11:00', endTime: '13:00' }
    });
    assert.equal(overlapAvail.status, 409);
    console.log('✔ 5. Adding tutor offerings and availability (with overlap/duplicate guards)');

    // 6. Searching Tutors
    const searchRes = await api(`/tutors?search=Zara&subjectId=${progSubject.subjectId}&dayOfWeek=3&sortBy=recently_added`);
    assert.equal(searchRes.status, 200);
    assert.ok(searchRes.data.tutors.some((t) => t.tutorId === studentId));
    console.log('✔ 6. Searching & filtering tutors via sp_GetAvailableTutors');

    // Login as seeded learner (Ayesha Khan) to book testStudent
    const ayeshaLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: 'ayesha.khan@skillswap.edu', password: 'Student@123' }
    });
    assert.equal(ayeshaLogin.status, 200);
    const ayeshaToken = ayeshaLogin.data.token;

    // 7. Booking a Tutoring Session (plus self-booking & invalid availability checks)
    const futureWed = nextDateForWeekday(3, 3);

    const selfBook = await api('/bookings', {
      method: 'POST',
      token: studentToken,
      body: {
        tutorId: studentId,
        subjectId: progSubject.subjectId,
        bookingDate: futureWed,
        startTime: '10:00',
        endTime: '11:00'
      }
    });
    assert.equal(selfBook.status, 400);

    const outOfAvailBook = await api('/bookings', {
      method: 'POST',
      token: ayeshaToken,
      body: {
        tutorId: studentId,
        subjectId: progSubject.subjectId,
        bookingDate: futureWed,
        startTime: '15:00',
        endTime: '16:00'
      }
    });
    assert.equal(outOfAvailBook.status, 400);

    const bookRes = await api('/bookings', {
      method: 'POST',
      token: ayeshaToken,
      body: {
        tutorId: studentId,
        subjectId: progSubject.subjectId,
        bookingDate: futureWed,
        startTime: '10:00',
        endTime: '11:00',
        message: 'Integration test booking'
      }
    });
    assert.equal(bookRes.status, 201);
    const bookingId1 = bookRes.data.booking.bookingId;
    console.log('✔ 7. Booking creation + self-booking & availability validation');

    // 8. Accepting a Booking
    const acceptRes = await api(`/bookings/${bookingId1}/accept`, {
      method: 'PATCH',
      token: studentToken
    });
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.data.booking.status, 'Accepted');
    console.log('✔ 8. Accepting a booking');

    // 9. Preventing Overlapping Bookings (learner overlap, concurrency race test, & availability delete conflict)
    const tutorOverlapRes = await api('/bookings', {
      method: 'POST',
      token: ayeshaToken,
      body: {
        tutorId: studentId,
        subjectId: progSubject.subjectId,
        bookingDate: futureWed,
        startTime: '10:30',
        endTime: '11:30'
      }
    });
    assert.equal(tutorOverlapRes.status, 409);

    // Concurrent race condition check: two simultaneous requests by the same learner for the same open slot
    const raceWed = nextDateForWeekday(3, 5);
    const [race1, race2] = await Promise.all([
      api('/bookings', {
        method: 'POST',
        token: ayeshaToken,
        body: {
          tutorId: studentId,
          subjectId: progSubject.subjectId,
          bookingDate: raceWed,
          startTime: '10:00',
          endTime: '11:00',
          message: 'Concurrent request A'
        }
      }),
      api('/bookings', {
        method: 'POST',
        token: ayeshaToken,
        body: {
          tutorId: studentId,
          subjectId: progSubject.subjectId,
          bookingDate: raceWed,
          startTime: '10:00',
          endTime: '11:00',
          message: 'Concurrent request B'
        }
      })
    ]);
    const raceStatuses = [race1.status, race2.status].sort();
    assert.deepEqual(raceStatuses, [201, 409]);

    // Deleting availability that conflicts with accepted booking must be blocked
    const delAvailConflict = await api(`/availability/${availId}`, {
      method: 'DELETE',
      token: studentToken
    });
    assert.equal(delAvailConflict.status, 409);
    console.log('✔ 9. Preventing overlapping bookings, race conditions, and conflicting availability deletion');

    // 10. Cancelling Bookings
    const secondWed = nextDateForWeekday(3, 4);
    const bookRes2 = await api('/bookings', {
      method: 'POST',
      token: ayeshaToken,
      body: {
        tutorId: studentId,
        subjectId: progSubject.subjectId,
        bookingDate: secondWed,
        startTime: '11:00',
        endTime: '12:00',
        message: 'Booking to cancel'
      }
    });
    assert.equal(bookRes2.status, 201);
    const cancelRes = await api(`/bookings/${bookRes2.data.booking.bookingId}/cancel`, {
      method: 'PATCH',
      token: ayeshaToken
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.data.booking.status, 'Cancelled');
    console.log('✔ 10. Cancelling bookings');

    // 11. Completing Sessions
    const completeRes = await api(`/bookings/${bookingId1}/complete`, {
      method: 'PATCH',
      token: studentToken
    });
    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.data.booking.status, 'Completed');
    console.log('✔ 11. Completing tutoring session');

    // 12. Submitting Reviews
    const reviewRes = await api('/reviews', {
      method: 'POST',
      token: ayeshaToken,
      body: {
        bookingId: bookingId1,
        rating: 5,
        comment: 'Excellent integration test session!'
      }
    });
    assert.equal(reviewRes.status, 201);
    const reviewId = reviewRes.data.review.reviewId;
    console.log('✔ 12. Submitting review for completed booking');

    // 13. Preventing Duplicate Reviews
    const dupReviewRes = await api('/reviews', {
      method: 'POST',
      token: ayeshaToken,
      body: {
        bookingId: bookingId1,
        rating: 4,
        comment: 'Duplicate attempt'
      }
    });
    assert.equal(dupReviewRes.status, 409);
    console.log('✔ 13. Preventing duplicate reviews');

    // 14. Admin Account Access Control
    const studentAdminTry = await api('/admin/dashboard', { token: studentToken });
    assert.equal(studentAdminTry.status, 403);

    const adminLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: 'admin@skillswap.edu', password: 'Admin@123' }
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.data.token;

    const adminDash = await api('/admin/dashboard', { token: adminToken });
    assert.equal(adminDash.status, 200);
    assert.ok(adminDash.data.statistics.registeredStudents >= 8);
    console.log('✔ 14. Admin access control');

    // 15. Subject Management (create, update, prevent delete when used, safe delete unused)
    const newSubjectName = `TestSubject_${uniqueSuffix}`;
    const createSub = await api('/subjects', {
      method: 'POST',
      token: adminToken,
      body: { subjectName: newSubjectName, description: 'Temporary test subject' }
    });
    assert.equal(createSub.status, 201);
    const newSubjectId = createSub.data.subject.subjectId;

    const updateSub = await api(`/subjects/${newSubjectId}`, {
      method: 'PUT',
      token: adminToken,
      body: { subjectName: `${newSubjectName}_Edited`, description: 'Edited description' }
    });
    assert.equal(updateSub.status, 200);

    // Referenced subject cannot be deleted
    const delUsedSub = await api(`/subjects/${progSubject.subjectId}`, {
      method: 'DELETE',
      token: adminToken
    });
    assert.equal(delUsedSub.status, 409);

    const delSafeSub = await api(`/subjects/${newSubjectId}`, {
      method: 'DELETE',
      token: adminToken
    });
    assert.equal(delSafeSub.status, 200);
    console.log('✔ 15. Subject CRUD and safe deletion');

    // 16. Account Activation / Deactivation & Review Moderation
    const deactivateRes = await api(`/admin/users/${studentId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { accountStatus: 'Inactive' }
    });
    assert.equal(deactivateRes.status, 200);
    assert.equal(deactivateRes.data.user.accountStatus, 'Inactive');

    const deactivatedLogin = await api('/auth/login', {
      method: 'POST',
      body: { email: testStudentEmail, password: 'Password123!' }
    });
    assert.equal(deactivatedLogin.status, 403);

    const deactivatedTokenCheck = await api('/auth/me', { token: studentToken });
    assert.equal(deactivatedTokenCheck.status, 403);

    const reactivateRes = await api(`/admin/users/${studentId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { accountStatus: 'Active' }
    });
    assert.equal(reactivateRes.status, 200);
    assert.equal(reactivateRes.data.user.accountStatus, 'Active');

    const delReviewRes = await api(`/admin/reviews/${reviewId}`, {
      method: 'DELETE',
      token: adminToken
    });
    assert.equal(delReviewRes.status, 200);
    console.log('✔ 16. Account activation/deactivation & review moderation');

    // Clean up temporary test records so database stays neat
    const pool = await getPool();
    await pool.request().query(`
      DELETE FROM dbo.Notifications WHERE UserID = ${studentId};
      DELETE FROM dbo.Bookings WHERE TutorID = ${studentId} OR LearnerID = ${studentId};
      DELETE FROM dbo.Availability WHERE AvailabilityID = ${availId};
      DELETE FROM dbo.TutorOfferings WHERE OfferingID = ${offeringId};
      DELETE FROM dbo.Users WHERE UserID = ${studentId};
    `);

    console.log('\n🎉 All 16 backend integration test suites passed!\n');
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await closePool().catch(() => {});
  }
}

runTests().catch((err) => {
  console.error('\n✖ Integration tests failed:', err);
  process.exit(1);
});
