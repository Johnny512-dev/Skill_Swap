import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  HeartHandshake,
  Search,
  Sparkles,
  Users
} from 'lucide-react';
import { dashboardService } from '../services/dashboardService';
import { useAuth } from '../context/AuthContext';
import TutorCard from '../components/TutorCard';
import { CardSkeleton } from '../components/LoadingSkeleton';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Create your account',
    description:
      'Sign up once with your university email and registration number. Every student can both learn and teach.',
    icon: GraduationCap
  },
  {
    step: '02',
    title: 'Find the right tutor',
    description:
      'Search peers by subject, department, rating, and weekly availability to match your study schedule.',
    icon: Search
  },
  {
    step: '03',
    title: 'Book a session',
    description:
      'Choose an open time slot, share the topics you want to focus on, and submit a booking request.',
    icon: Calendar
  },
  {
    step: '04',
    title: 'Learn and share knowledge',
    description:
      'Complete your session, leave honest feedback, and help grow a supportive campus learning community.',
    icon: HeartHandshake
  }
];

const WHY_SKILLSWAP = [
  {
    title: 'Student-focused learning',
    description:
      'Learn from peers who recently excelled in the same coursework, labs, and university exams.',
    icon: Users
  },
  {
    title: 'Free tutoring',
    description:
      'Voluntary peer support built for accessibility across the entire campus with zero fees.',
    icon: Sparkles
  },
  {
    title: 'Flexible scheduling',
    description:
      'Browse weekly availability windows and book around lectures, labs, and assignment deadlines.',
    icon: Clock
  },
  {
    title: 'Collaborative education',
    description:
      'Switch seamlessly between booking sessions as a learner and mentoring peers in your strongest subjects.',
    icon: Award
  }
];

export default function LandingPage() {
  const { isAuthenticated, isAdmin, user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardService
      .getPublicOverview()
      .then((data) => setOverview(data))
      .catch(() => setOverview(null))
      .finally(() => setLoading(false));
  }, []);

  const stats = overview?.statistics || {
    registeredStudents: 0,
    activeTutors: 0,
    availableSubjects: 0,
    completedSessions: 0
  };
  const featuredTutors = overview?.featuredTutors || [];
  const popularSubjects = overview?.popularSubjects || [];

  const becomeTutorLink = isAuthenticated
    ? isAdmin
      ? '/admin'
      : '/dashboard/teaching'
    : '/register';

  return (
    <div>
      <section className="hero">
        <div>
          <h1>Learn together.<br/><span>Teach each other.</span></h1>
          <p>Find a student who can help with your next exam, or share a subject you know well. Every session is free.</p>
          <div className="flex flex-wrap gap-3">
            <Link to={isAuthenticated && !isAdmin ? '/dashboard/tutors' : '/tutors'} className="btn-primary px-5 py-3">Find a tutor <ArrowRight size={17}/></Link>
            <Link to={becomeTutorLink} className="btn-secondary px-5 py-3">Become a tutor</Link>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <span className="glass"><BookOpen size={19}/> Peer tutoring</span>
          <span className="glass"><CheckCircle2 size={19}/> Free for students</span>
        </div>
      </section>

      {/* Real Database Statistics */}
      <section className="border-b border-[#E2E8F0] bg-[#F8FAFC] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Registered Students', value: stats.registeredStudents },
              { label: 'Active Tutors', value: stats.activeTutors },
              { label: 'Available Subjects', value: stats.availableSubjects },
              { label: 'Completed Sessions', value: stats.completedSessions }
            ].map((item) => (
              <div key={item.label} className="card px-6 py-5">
                <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
                  {item.label}
                </p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-[#111827]">
                  {loading || !overview ? '—' : item.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
              How It Works
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
              From finding help to mastering the subject in four simple steps
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="card p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-bold text-[#64748B]">{item.step}</span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[#111827]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      { (loading || featuredTutors.length > 0) && <>
      <section className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
                Featured Tutors
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
                Top-rated peer mentors on campus
              </h2>
            </div>
            <Link to="/tutors" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4F46E5] hover:underline">
              Browse all tutors
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-9">
            {loading ? (
              <CardSkeleton count={4} />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {featuredTutors.map((tutor) => (
                  <TutorCard key={tutor.tutorId} tutor={tutor} currentUserId={user?.userId} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      </>}
      {popularSubjects.length > 0 && <>
      <section className="border-t border-[#E2E8F0] bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
              Popular Subjects
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
              Explore peer tutoring across core university courses
            </h2>
          </div>

          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {popularSubjects.slice(0, 8).map((subject) => (
              <Link
                key={subject.subjectId}
                to={`/tutors?subjectId=${subject.subjectId}`}
                className="card group flex flex-col justify-between p-5 transition-all hover:border-indigo-200 hover:shadow-elevated"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#111827] group-hover:text-[#4F46E5]">
                      {subject.subjectName}
                    </h3>
                    <ArrowRight className="h-4 w-4 text-[#64748B] transition-transform group-hover:translate-x-0.5 group-hover:text-[#4F46E5]" />
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#64748B]">
                    {subject.description || 'Peer-led study assistance and exam preparation.'}
                  </p>
                </div>
                <p className="mt-4 text-xs font-medium text-[#4F46E5]">
                  {subject.tutorCount} active {subject.tutorCount === 1 ? 'tutor' : 'tutors'}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      </>}
      {/* Why SkillSwap */}
      <section id="about" className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4F46E5]">
              Why SkillSwap
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
              Designed specifically for university peer learning
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_SKILLSWAP.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="card p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[#111827]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
