import AIStudyPage from './pages/study/AIStudyPage';
import WorkspacePage from './pages/study/WorkspacePage';
import ResourcesPage from './pages/study/ResourcesPage';
import FlashcardsPage from './pages/study/FlashcardsPage';
import StudyPlannerPage from './pages/study/StudyPlannerPage';
import SessionHubPage from './pages/meetings/SessionHubPage';
import MeetingPage from './pages/meetings/MeetingPage';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import AdminLayout from './layouts/AdminLayout';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import FindTutorsPage from './pages/tutors/FindTutorsPage';
import TutorProfilePage from './pages/tutors/TutorProfilePage';

import StudentOverviewPage from './pages/dashboard/StudentOverviewPage';
import MyTeachingPage from './pages/tutors/MyTeachingPage';
import AvailabilityPage from './pages/tutors/AvailabilityPage';
import MyBookingsPage from './pages/bookings/MyBookingsPage';
import ReviewsPage from './pages/dashboard/ReviewsPage';
import ProfilePage from './pages/profile/ProfilePage';
import SettingsPage from './pages/profile/SettingsPage';

import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import ManageStudentsPage from './pages/admin/ManageStudentsPage';
import ManageTutorsPage from './pages/admin/ManageTutorsPage';
import ManageSubjectsPage from './pages/admin/ManageSubjectsPage';
import ManageBookingsPage from './pages/admin/ManageBookingsPage';
import ManageReviewsPage from './pages/admin/ManageReviewsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              borderRadius: '10px',
              border: '1px solid var(--edge)',
              background: 'var(--surface)',
              color: 'var(--ink)',
              fontSize: '13px',
              fontWeight: 500
            }
          }}
        />

        <Routes>
          {/* Public Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/tutors" element={<FindTutorsPage />} />
            <Route path="/tutors/:id" element={<TutorProfilePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          {/* Student Dashboard Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute requiredRole="Student">
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<StudentOverviewPage />} />
            <Route path="tutors" element={<FindTutorsPage insideDashboard />} />
            <Route path="teaching" element={<MyTeachingPage />} />
            <Route path="bookings" element={<MyBookingsPage />} />
            <Route path="toolkit" element={<WorkspacePage />} />
            <Route path="ai" element={<AIStudyPage />} />
            <Route path="resources" element={<ResourcesPage />} />
            <Route path="flashcards" element={<FlashcardsPage />} />
            <Route path="planner" element={<StudyPlannerPage />} />
            <Route path="sessions" element={<SessionHubPage />} />
            <Route path="meeting/:id" element={<MeetingPage />} />
            <Route path="availability" element={<AvailabilityPage />} />
            <Route path="reviews" element={<ReviewsPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          {/* Admin Dashboard Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="Admin">
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminOverviewPage />} />
            <Route path="students" element={<ManageStudentsPage />} />
            <Route path="tutors" element={<ManageTutorsPage />} />
            <Route path="subjects" element={<ManageSubjectsPage />} />
            <Route path="bookings" element={<ManageBookingsPage />} />
            <Route path="reviews" element={<ManageReviewsPage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
