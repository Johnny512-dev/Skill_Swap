import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { BookMarked, Pencil, Plus, Trash2 } from 'lucide-react';
import { subjectService } from '../../services/subjectService';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/LoadingSkeleton';
import { getErrorMessage } from '../../utils/formatters';

export default function ManageSubjectsPage() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [form, setForm] = useState({ subjectName: '', description: '' });
  const [saving, setSaving] = useState(false);

  const loadSubjects = async () => {
    setLoading(true);
    try {
      const res = await subjectService.getSubjects();
      setSubjects(res.subjects || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubjects();
  }, []);

  const openAdd = () => {
    setEditingSubject(null);
    setForm({ subjectName: '', description: '' });
    setModalOpen(true);
  };

  const openEdit = (subject) => {
    setEditingSubject(subject);
    setForm({
      subjectName: subject.subjectName,
      description: subject.description || ''
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingSubject) {
        await subjectService.updateSubject(editingSubject.subjectId, form);
        toast.success('Subject updated successfully.');
      } else {
        await subjectService.createSubject(form);
        toast.success('Subject added successfully.');
      }
      setModalOpen(false);
      loadSubjects();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (subject) => {
    if (!window.confirm(`Delete subject "${subject.subjectName}"?`)) return;
    try {
      await subjectService.deleteSubject(subject.subjectId);
      toast.success(`"${subject.subjectName}" deleted.`);
      setSubjects((prev) => prev.filter((s) => s.subjectId !== subject.subjectId));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Manage Subjects</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Add, edit, or safely remove academic subjects offered on SkillSwap.
          </p>
        </div>

        <button type="button" onClick={openAdd} className="btn-primary self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Add Subject
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={6} cols={4} />
      ) : subjects.length === 0 ? (
        <EmptyState
          icon={BookMarked}
          title="No subjects defined"
          description="Create academic subjects so student tutors can list their offerings."
          action={
            <button type="button" onClick={openAdd} className="btn-primary">
              Add First Subject
            </button>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <tr>
                  <th className="px-5 py-3.5">Subject Name</th>
                  <th className="px-5 py-3.5">Description</th>
                  <th className="px-5 py-3.5">Active Tutors</th>
                  <th className="px-5 py-3.5">Bookings</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {subjects.map((sub) => (
                  <tr key={sub.subjectId} className="hover:bg-slate-50/60">
                    <td className="px-5 py-4 font-semibold text-[#111827]">{sub.subjectName}</td>
                    <td className="max-w-md px-5 py-4 text-xs text-[#64748B]">
                      {sub.description || '—'}
                    </td>
                    <td className="px-5 py-4 text-[#111827]">{sub.tutorCount}</td>
                    <td className="px-5 py-4 text-[#64748B]">{sub.bookingCount}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(sub)}
                          className="btn-secondary px-2.5 py-1.5 text-xs"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(sub)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#EF4444] hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingSubject ? 'Edit Subject' : 'Add New Subject'}
        subtitle="Unique subject names are enforced by SQL Server."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#111827]">
              Subject Name
            </label>
            <input
              type="text"
              value={form.subjectName}
              onChange={(e) => setForm((f) => ({ ...f, subjectName: e.target.value }))}
              placeholder="e.g., Artificial Intelligence"
              maxLength={150}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#111827]">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Brief overview of topics covered..."
              maxLength={2000}
              className="input-field resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingSubject ? 'Save Changes' : 'Create Subject'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
