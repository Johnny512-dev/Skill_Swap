import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CalendarClock, Clock, Pencil, Plus, Trash2 } from 'lucide-react';
import { availabilityService } from '../../services/availabilityService';
import { useAuth } from '../../context/AuthContext';
import { WEEKDAYS } from '../../utils/constants';
import { formatTime12h, getErrorMessage, getWeekdayName } from '../../utils/formatters';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';

export default function AvailabilityPage() {
  const { user } = useAuth();
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);

  // Add multiple weekdays at once
  const [selectedDays, setSelectedDays] = useState([1]);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('12:00');
  const [submitting, setSubmitting] = useState(false);

  // Edit single slot modal
  const [editingSlot, setEditingSlot] = useState(null);
  const [editForm, setEditForm] = useState({ dayOfWeek: 1, startTime: '10:00', endTime: '12:00' });
  const [savingEdit, setSavingEdit] = useState(false);

  const loadSlots = useCallback(async () => {
    if (!user?.userId) return;
    setLoading(true);
    try {
      const res = await availabilityService.getByTutor(user.userId);
      setSlots(res.slots || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user?.userId]);

  useEffect(() => {
    loadSlots();
  }, [loadSlots]);

  const toggleDay = (dayValue) => {
    setSelectedDays((prev) =>
      prev.includes(dayValue) ? prev.filter((d) => d !== dayValue) : [...prev, dayValue]
    );
  };

  const handleAddSlots = async (e) => {
    e.preventDefault();
    if (selectedDays.length === 0) {
      toast.error('Please select at least one weekday.');
      return;
    }
    if (startTime >= endTime) {
      toast.error('Start time must be earlier than end time.');
      return;
    }

    setSubmitting(true);
    let addedCount = 0;
    const errors = [];

    for (const day of selectedDays) {
      try {
        await availabilityService.createSlot({ dayOfWeek: day, startTime, endTime });
        addedCount += 1;
      } catch (err) {
        errors.push(`${getWeekdayName(day)}: ${getErrorMessage(err)}`);
      }
    }

    if (addedCount > 0) {
      toast.success(`Added ${addedCount} availability ${addedCount === 1 ? 'slot' : 'slots'}.`);
      await loadSlots();
    }
    if (errors.length > 0) {
      toast.error(errors[0]);
    }

    setSubmitting(false);
  };

  const openEditModal = (slot) => {
    setEditingSlot(slot);
    setEditForm({
      dayOfWeek: slot.dayOfWeek,
      startTime: slot.startTime,
      endTime: slot.endTime
    });
  };

  const handleUpdateSlot = async (e) => {
    e.preventDefault();
    if (editForm.startTime >= editForm.endTime) {
      toast.error('Start time must be earlier than end time.');
      return;
    }
    setSavingEdit(true);
    try {
      await availabilityService.updateSlot(editingSlot.availabilityId, {
        dayOfWeek: Number(editForm.dayOfWeek),
        startTime: editForm.startTime,
        endTime: editForm.endTime
      });
      toast.success('Availability slot updated.');
      setEditingSlot(null);
      loadSlots();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteSlot = async (slot) => {
    const confirmed = window.confirm(
      `Delete your ${getWeekdayName(slot.dayOfWeek)} (${formatTime12h(slot.startTime)} – ${formatTime12h(slot.endTime)}) availability slot?`
    );
    if (!confirmed) return;

    try {
      await availabilityService.deleteSlot(slot.availabilityId);
      toast.success('Availability slot deleted.');
      setSlots((prev) => prev.filter((s) => s.availabilityId !== slot.availabilityId));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  // Order display Monday -> Sunday for weekly schedule clarity
  const orderedWeekdays = [
    ...WEEKDAYS.filter((d) => d.value !== 0),
    WEEKDAYS.find((d) => d.value === 0)
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
          Availability Management
        </h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Set recurring weekly time slots when learners can request tutoring sessions with you.
        </p>
      </div>

      {/* Add Weekly Availability Card */}
      <div className="card p-6">
        <h2 className="text-base font-semibold text-[#111827]">Add Availability Slots</h2>
        <p className="mt-0.5 text-xs text-[#64748B]">
          Select one or more weekdays and specify your open hours. Overlapping slots are prevented automatically.
        </p>

        <form onSubmit={handleAddSlots} className="mt-5 space-y-5">
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Weekdays
            </label>
            <div className="flex flex-wrap gap-2">
              {orderedWeekdays.map((day) => {
                const active = selectedDays.includes(day.value);
                return (
                  <button
                    key={day.value}
                    type="button"
                    onClick={() => toggleDay(day.value)}
                    className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#4F46E5] bg-[#4F46E5] text-white'
                        : 'border-[#E2E8F0] bg-white text-[#111827] hover:bg-slate-50'
                    }`}
                  >
                    {day.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 sm:items-end">
            <div>
              <label htmlFor="startTime" className="mb-1.5 block text-sm font-medium text-[#111827]">
                Start Time
              </label>
              <input
                id="startTime"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="input-field"
                required
              />
            </div>

            <div>
              <label htmlFor="endTime" className="mb-1.5 block text-sm font-medium text-[#111827]">
                End Time
              </label>
              <input
                id="endTime"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="input-field"
                required
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary py-2.5">
              <Plus className="h-4 w-4" />
              {submitting ? 'Adding...' : 'Add Time Slot(s)'}
            </button>
          </div>
        </form>
      </div>

      {/* Existing Weekly Schedule */}
      {loading ? (
        <div className="card p-6 animate-pulse space-y-3">
          <div className="h-5 w-40 rounded bg-slate-200" />
          <div className="h-14 rounded-lg bg-slate-100" />
          <div className="h-14 rounded-lg bg-slate-100" />
        </div>
      ) : slots.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No availability slots published"
          description="Use the schedule builder above to select weekdays and hours when you are available to tutor."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {orderedWeekdays.map((day) => {
            const daySlots = slots.filter((s) => Number(s.dayOfWeek) === day.value);
            if (daySlots.length === 0) return null;

            return (
              <div key={day.value} className="card p-5">
                <div className="mb-3 flex items-center justify-between border-b border-[#E2E8F0] pb-2.5">
                  <h3 className="text-sm font-semibold text-[#111827]">{day.label}</h3>
                  <span className="text-xs font-medium text-[#64748B]">
                    {daySlots.length} {daySlots.length === 1 ? 'slot' : 'slots'}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {daySlots.map((slot) => (
                    <div
                      key={slot.availabilityId}
                      className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2 text-sm font-medium text-[#111827]">
                        <Clock className="h-4 w-4 text-[#4F46E5]" />
                        <span>
                          {formatTime12h(slot.startTime)} – {formatTime12h(slot.endTime)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(slot)}
                          className="rounded-lg p-1.5 text-[#64748B] hover:bg-white hover:text-[#4F46E5]"
                          aria-label="Edit slot"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSlot(slot)}
                          className="rounded-lg p-1.5 text-[#64748B] hover:bg-white hover:text-[#EF4444]"
                          aria-label="Delete slot"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Modal */}
      <Modal
        isOpen={Boolean(editingSlot)}
        onClose={() => setEditingSlot(null)}
        title="Edit Availability Slot"
        subtitle="Conflicts with accepted upcoming bookings are prevented automatically."
      >
        <form onSubmit={handleUpdateSlot} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#111827]">Weekday</label>
            <select
              value={editForm.dayOfWeek}
              onChange={(e) => setEditForm((f) => ({ ...f, dayOfWeek: Number(e.target.value) }))}
              className="input-field"
            >
              {orderedWeekdays.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">Start Time</label>
              <input
                type="time"
                value={editForm.startTime}
                onChange={(e) => setEditForm((f) => ({ ...f, startTime: e.target.value }))}
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#111827]">End Time</label>
              <input
                type="time"
                value={editForm.endTime}
                onChange={(e) => setEditForm((f) => ({ ...f, endTime: e.target.value }))}
                className="input-field"
                required
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
            <button type="button" onClick={() => setEditingSlot(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={savingEdit} className="btn-primary">
              {savingEdit ? 'Updating...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
