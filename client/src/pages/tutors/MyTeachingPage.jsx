import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Award,
  BookOpen,
  Briefcase,
  CalendarClock,
  MapPin,
  Pencil,
  Plus,
  Trash2
} from 'lucide-react';
import { tutorService } from '../../services/tutorService';
import { subjectService } from '../../services/subjectService';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import { CardSkeleton } from '../../components/LoadingSkeleton';
import { getErrorMessage } from '../../utils/formatters';

const EMPTY_FORM = {
  subjectId: '',
  qualifications: '',
  experience: '',
  description: '',
  teachingPreferences: ''
};

export default function MyTeachingPage() {
  const [offerings, setOfferings] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingOffering, setEditingOffering] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [offRes, subRes] = await Promise.all([
        tutorService.getMyOfferings(),
        subjectService.getSubjects()
      ]);
      setOfferings(offRes.offerings || []);
      setSubjects(subRes.subjects || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const offeredSubjectIds = new Set(offerings.map((o) => Number(o.subjectId)));
  const availableSubjectsToAdd = subjects.filter((s) => !offeredSubjectIds.has(Number(s.subjectId)));

  const openAddModal = () => {
    setEditingOffering(null);
    setForm({
      ...EMPTY_FORM,
      subjectId: availableSubjectsToAdd[0] ? String(availableSubjectsToAdd[0].subjectId) : ''
    });
    setModalOpen(true);
  };

  const openEditModal = (offering) => {
    setEditingOffering(offering);
    setForm({
      subjectId: String(offering.subjectId),
      qualifications: offering.qualifications || '',
      experience: offering.experience || '',
      description: offering.description || '',
      teachingPreferences: offering.teachingPreferences || ''
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingOffering) {
        await tutorService.updateOffering(editingOffering.offeringId, {
          qualifications: form.qualifications,
          experience: form.experience,
          description: form.description,
          teachingPreferences: form.teachingPreferences
        });
        toast.success('Teaching offering updated!');
      } else {
        await tutorService.createOffering({
          subjectId: Number(form.subjectId),
          qualifications: form.qualifications,
          experience: form.experience,
          description: form.description,
          teachingPreferences: form.teachingPreferences
        });
        toast.success('New teaching subject added!');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (offering) => {
    const confirmed = window.confirm(
      `Remove "${offering.subjectName}" from your teaching offerings?`
    );
    if (!confirmed) return;

    try {
      await tutorService.deleteOffering(offering.offeringId);
      toast.success(`${offering.subjectName} offering removed.`);
      setOfferings((prev) => prev.filter((o) => o.offeringId !== offering.offeringId));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
            My Teaching &amp; Offerings
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Add subjects you can tutor, highlight your qualifications, and set teaching preferences.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/dashboard/availability" className="btn-secondary">
            <CalendarClock className="h-4 w-4 text-[#4F46E5]" />
            Manage Availability
          </Link>
          <button
            type="button"
            onClick={openAddModal}
            disabled={availableSubjectsToAdd.length === 0}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" />
            Add Teaching Subject
          </button>
        </div>
      </div>

      {/* Helpful Reminder Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-indigo-200 bg-[#EEF2FF]/70 px-5 py-4 sm:flex-row sm:items-center">
        <p className="text-sm text-[#111827]">
          To appear with bookable time slots in <strong>Find Tutors</strong>, make sure you also add
          your weekly availability slots.
        </p>
        <Link
          to="/dashboard/availability"
          className="shrink-0 text-sm font-semibold text-[#4F46E5] hover:underline"
        >
          Configure Weekly Schedule →
        </Link>
      </div>

      {loading ? (
        <CardSkeleton count={3} />
      ) : offerings.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="You haven't added any teaching subjects yet"
          description="Share your academic strengths with fellow students by listing subjects you feel confident tutoring."
          action={
            <button type="button" onClick={openAddModal} className="btn-primary">
              <Plus className="h-4 w-4" />
              Add Your First Subject
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {offerings.map((offering) => (
            <div key={offering.offeringId} className="card flex flex-col justify-between p-6">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center rounded-md border border-indigo-100 bg-[#EEF2FF] px-2.5 py-1 text-xs font-semibold text-[#4F46E5]">
                      {offering.subjectName}
                    </span>
                    <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
                      {offering.description || 'No description provided yet.'}
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-[#E2E8F0] pt-4 text-xs text-[#64748B]">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 shrink-0 text-[#4F46E5]" />
                    <span>
                      <strong className="text-[#111827]">Qualifications:</strong>{' '}
                      {offering.qualifications || 'Not specified'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4 shrink-0 text-[#4F46E5]" />
                    <span>
                      <strong className="text-[#111827]">Experience:</strong>{' '}
                      {offering.experience || 'Not specified'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0 text-[#16A34A]" />
                    <span>
                      <strong className="text-[#111827]">Preferences:</strong>{' '}
                      {offering.teachingPreferences || 'Flexible campus meetup'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 border-t border-[#E2E8F0] pt-4">
                <button
                  type="button"
                  onClick={() => openEditModal(offering)}
                  className="btn-secondary py-1.5 text-xs"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(offering)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-[#EF4444] transition-colors hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingOffering ? `Edit ${editingOffering.subjectName}` : 'Add Teaching Subject'}
        subtitle="Provide accurate academic details so learners know how you can help."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {!editingOffering && (
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">Subject</label>
              <select
                value={form.subjectId}
                onChange={(e) => setForm((f) => ({ ...f, subjectId: e.target.value }))}
                className="input-field"
                required
              >
                {availableSubjectsToAdd.map((s) => (
                  <option key={s.subjectId} value={s.subjectId}>
                    {s.subjectName}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#111827]">
              Academic Qualifications
            </label>
            <input
              type="text"
              value={form.qualifications}
              onChange={(e) => setForm((f) => ({ ...f, qualifications: e.target.value }))}
              placeholder="e.g., CGPA 3.75 | Grade A in Database Systems"
              maxLength={255}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#111827]">
              Tutoring Experience
            </label>
            <input
              type="text"
              value={form.experience}
              onChange={(e) => setForm((f) => ({ ...f, experience: e.target.value }))}
              placeholder="e.g., 2 semesters peer lab mentor"
              maxLength={255}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#111827]">
              Teaching Preferences
            </label>
            <input
              type="text"
              value={form.teachingPreferences}
              onChange={(e) => setForm((f) => ({ ...f, teachingPreferences: e.target.value }))}
              placeholder="e.g., 1-on-1 in Main Library or Small Group (2-3)"
              maxLength={255}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#111827]">
              Tutor Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Topics you specialize in and how you structure sessions..."
              maxLength={2000}
              className="input-field resize-none"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingOffering ? 'Save Changes' : 'Add Subject'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
