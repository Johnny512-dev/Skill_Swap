import { AppearanceSettings } from '../../components/Appearance';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Eye, EyeOff, KeyRound, Shield } from 'lucide-react';
import { userService } from '../../services/userService';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/StatusBadge';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';

export default function SettingsPage() {
  const { user } = useAuth();

  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (form.newPassword.length < 6 || new TextEncoder().encode(form.newPassword).length > 72 || form.newPassword.includes('\0')) {
      toast.error('New password must be 6 or more characters and at most 72 UTF-8 bytes, without null bytes.');
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }

    setSaving(true);
    try {
      await userService.changePassword(form);
      toast.success('Password updated successfully.');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Account Settings</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Manage your password and inspect your account role and status.
        </p>
      </div>

      <AppearanceSettings />
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Change Password */}
        <form onSubmit={handleChangePassword} className="card space-y-4 p-6 lg:col-span-2">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-4">
            <KeyRound className="h-5 w-5 text-[#4F46E5]" />
            <h2 className="text-base font-semibold text-[#111827]">Change Password</h2>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#111827]">
              Current Password
            </label>
            <div className="relative">
              <input
                type={showCurrent ? 'text' : 'password'}
                value={form.currentPassword}
                onChange={(e) => setForm((f) => ({ ...f, currentPassword: e.target.value }))}
                className="input-field pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowCurrent((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#111827]"
              >
                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showNew ? 'text' : 'password'}
                  value={form.newPassword}
                  onChange={(e) => setForm((f) => ({ ...f, newPassword: e.target.value }))}
                  placeholder="Minimum 6 characters"
                  className="input-field pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#111827]"
                >
                  {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">
                Confirm New Password
              </label>
              <input
                type={showNew ? 'text' : 'password'}
                value={form.confirmPassword}
                onChange={(e) => setForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                className="input-field"
                required
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-[#E2E8F0] pt-4">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>

        {/* Account Security Summary */}
        <div className="card h-fit space-y-4 p-6">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-4">
            <Shield className="h-5 w-5 text-[#4F46E5]" />
            <h2 className="text-base font-semibold text-[#111827]">Account Governance</h2>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-[#64748B]">Account Role</span>
              <span className="rounded-md bg-[#EEF2FF] px-2.5 py-0.5 text-xs font-semibold text-[#4F46E5]">
                {user?.role}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#64748B]">Status</span>
              <StatusBadge status={user?.accountStatus || 'Active'} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#64748B]">Member Since</span>
              <span className="text-xs font-medium text-[#111827]">
                {formatDateTime(user?.createdAt)}
              </span>
            </div>
          </div>

          <p className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs leading-relaxed text-[#64748B]">
            Your student account can freely act as both a learner and a peer tutor. Administrative
            roles are managed strictly by university system administrators.
          </p>
        </div>
      </div>
    </div>
  );
}
