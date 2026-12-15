import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BookOpen, Camera, Save, Upload } from 'lucide-react';
import { userService } from '../../services/userService';
import { useAuth } from '../../context/AuthContext';
import Avatar from '../../components/Avatar';
import { DEPARTMENT_SUGGESTIONS, PRESET_AVATARS } from '../../utils/constants';
import { getErrorMessage } from '../../utils/formatters';

export default function ProfilePage() {
  const { updateUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    fullName: '',
    department: '',
    bio: '',
    profileImage: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    userService
      .getProfile()
      .then((res) => {
        const p = res.profile;
        setProfile(p);
        setForm({
          fullName: p.fullName || '',
          department: p.department || '',
          bio: p.bio || '',
          profileImage: p.profileImage || ''
        });
      })
      .catch((err) => toast.error(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await userService.updateProfile(form);
      updateUser(res.user);
      setProfile((prev) => ({ ...prev, ...res.user }));
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast.error('Please upload a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      toast.error('Image size must be 1.5 MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      setUploading(true);
      try {
        const res = await userService.uploadAvatar(reader.result);
        setForm((prev) => ({ ...prev, profileImage: res.profileImage }));
        updateUser({ ...profile, profileImage: res.profileImage });
        toast.success('Profile image uploaded!');
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  if (loading) {
    return (
      <div className="card animate-pulse p-8 space-y-4">
        <div className="h-20 w-20 rounded-full bg-slate-200" />
        <div className="h-10 rounded-lg bg-slate-100" />
        <div className="h-24 rounded-lg bg-slate-100" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">My Profile</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Update your academic bio, department, and profile avatar visible to campus peers.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile Form */}
        <form onSubmit={handleSave} className="card space-y-5 p-6 lg:col-span-2">
          <div className="flex flex-col gap-5 border-b border-[#E2E8F0] pb-6 sm:flex-row sm:items-center">
            <Avatar name={form.fullName} src={form.profileImage} size="xl" />
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="btn-secondary cursor-pointer py-1.5 text-xs">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? 'Uploading...' : 'Upload Photo'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>

                {form.profileImage && (
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, profileImage: '' }))}
                    className="text-xs font-medium text-[#64748B] hover:text-[#EF4444]"
                  >
                    Use Initials
                  </button>
                )}
              </div>

              <div>
                <p className="mb-1.5 flex items-center gap-1 text-xs font-medium text-[#64748B]">
                  <Camera className="h-3.5 w-3.5" />
                  Or choose a preset avatar:
                </p>
                <div className="flex flex-wrap gap-2">
                  {PRESET_AVATARS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, profileImage: preset.url }))}
                      className={`rounded-full border-2 p-0.5 transition-transform hover:scale-105 ${
                        form.profileImage === preset.url
                          ? 'border-[#4F46E5]'
                          : 'border-transparent'
                      }`}
                      title={preset.label}
                    >
                      <img src={preset.url} alt={preset.label} className="h-8 w-8 rounded-full" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">Full Name</label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">Department</label>
              <input
                type="text"
                list="profile-departments"
                value={form.department}
                onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                placeholder="e.g., Computer Science"
                className="input-field"
              />
              <datalist id="profile-departments">
                {DEPARTMENT_SUGGESTIONS.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#64748B]">
                University Email (Read-only)
              </label>
              <input type="text" value={profile?.email || ''} disabled className="input-field" />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#64748B]">
                Registration Number (Read-only)
              </label>
              <input
                type="text"
                value={profile?.registrationNumber || ''}
                disabled
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#111827]">
              Profile Image URL <span className="text-xs text-[#64748B]">(Optional)</span>
            </label>
            <input
              type="text"
              value={form.profileImage}
              onChange={(e) => setForm((f) => ({ ...f, profileImage: e.target.value }))}
              placeholder="/avatars/avatar-1.svg or https://..."
              maxLength={500}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#111827]">Academic Bio</label>
            <textarea
              rows={4}
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
              placeholder="Tell fellow students about your major, academic interests, and study style..."
              maxLength={2000}
              className="input-field resize-none"
            />
          </div>

          <div className="flex justify-end border-t border-[#E2E8F0] pt-4">
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>

        {/* Right Side: Teaching Subjects Summary */}
        <div className="card h-fit p-6">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4.5 w-4.5 text-[#4F46E5]" />
              <h2 className="text-base font-semibold text-[#111827]">My Teaching Subjects</h2>
            </div>
            <Link to="/dashboard/teaching" className="text-xs font-semibold text-[#4F46E5] hover:underline">
              Edit
            </Link>
          </div>

          {!profile?.offerings || profile.offerings.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm text-[#64748B]">You are not currently offering any subjects.</p>
              <Link to="/dashboard/teaching" className="btn-secondary mt-3 text-xs">
                Become a Tutor
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {profile.offerings.map((o) => (
                <div
                  key={o.offeringId}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                >
                  <p className="text-sm font-semibold text-[#111827]">{o.subjectName}</p>
                  {o.qualifications && (
                    <p className="mt-1 text-xs text-[#64748B]">{o.qualifications}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
