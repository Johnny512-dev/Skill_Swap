export const WEEKDAYS = [
  { value: 0, label: 'Sunday', short: 'Sun' },
  { value: 1, label: 'Monday', short: 'Mon' },
  { value: 2, label: 'Tuesday', short: 'Tue' },
  { value: 3, label: 'Wednesday', short: 'Wed' },
  { value: 4, label: 'Thursday', short: 'Thu' },
  { value: 5, label: 'Friday', short: 'Fri' },
  { value: 6, label: 'Saturday', short: 'Sat' }
];

export const BOOKING_STATUSES = ['All', 'Pending', 'Accepted', 'Completed', 'Rejected', 'Cancelled'];

export const STATUS_STYLES = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Accepted: 'bg-indigo-50 text-[#4F46E5] border-indigo-200',
  Completed: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
  Rejected: 'bg-red-50 text-[#EF4444] border-red-200',
  Cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  Active: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
  Inactive: 'bg-red-50 text-[#EF4444] border-red-200'
};

export const DEPARTMENT_SUGGESTIONS = [
  'Computer Science',
  'Software Engineering',
  'Data Science',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Electrical Engineering',
  'English & Humanities',
  'Business & Economics'
];

export const PRESET_AVATARS = [
  { id: 'avatar-1', label: 'Indigo Scholar', url: '/avatars/avatar-1.svg' },
  { id: 'avatar-2', label: 'Emerald Mentor', url: '/avatars/avatar-2.svg' },
  { id: 'avatar-3', label: 'Amber Researcher', url: '/avatars/avatar-3.svg' },
  { id: 'avatar-4', label: 'Slate Thinker', url: '/avatars/avatar-4.svg' },
  { id: 'avatar-5', label: 'Violet Coder', url: '/avatars/avatar-5.svg' },
  { id: 'avatar-6', label: 'Teal Analyst', url: '/avatars/avatar-6.svg' }
];
