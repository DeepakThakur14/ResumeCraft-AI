import { useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';

export default function CustomSectionEditor({
  section,
  onChange,
  onSaveSection,
}) {
  const entries = Array.isArray(section?.entries) ? section.entries : [];
  const [editingIdx, setEditingIdx] = useState(null);
  const [backup, setBackup] = useState(null);
  const [errMsg, setErrMsg] = useState('');

  const updateTitle = (title) => {
    onChange({ ...section, title });
  };

  const startAdd = () => {
    const next = [...entries, { title: '', subtitle: '', date: '', description: '' }];
    onChange({ ...section, entries: next });
    setBackup(null);
    setEditingIdx(next.length - 1);
    setErrMsg('');
  };

  const startEdit = (idx) => {
    setBackup({ ...entries[idx] });
    setEditingIdx(idx);
    setErrMsg('');
  };

  const updateEntry = (idx, key, val) => {
    const next = entries.map((e, i) => (i === idx ? { ...e, [key]: val } : e));
    onChange({ ...section, entries: next });
    setErrMsg('');
  };

  const saveEntry = (idx) => {
    if (!entries[idx]?.title?.trim()) {
      setErrMsg('Entry title is required.');
      return;
    }
    setEditingIdx(null);
    setBackup(null);
    if (onSaveSection) onSaveSection(section.title || 'Custom Section');
  };

  const cancelEdit = (idx) => {
    if (backup) {
      onChange({ ...section, entries: entries.map((e, i) => (i === idx ? backup : e)) });
    } else {
      onChange({ ...section, entries: entries.filter((_, i) => i !== idx) });
    }
    setEditingIdx(null);
    setBackup(null);
    setErrMsg('');
  };

  const deleteEntry = (idx) => {
    onChange({ ...section, entries: entries.filter((_, i) => i !== idx) });
    if (editingIdx === idx) {
      setEditingIdx(null);
      setBackup(null);
    }
  };

  const moveEntry = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= entries.length) return;
    const next = [...entries];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange({ ...section, entries: next });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Custom Section Heading Title *
            </label>
            <input
              type="text"
              value={section?.title || ''}
              onChange={(e) => updateTitle(e.target.value)}
              placeholder="e.g. Patents, Open Source, Speaking..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            type="button"
            onClick={startAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Entry
          </button>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-6 text-center">
          <p className="text-sm font-medium text-slate-700">No entries added in &ldquo;{section?.title || 'Custom Section'}&rdquo;</p>
          <p className="text-xs text-slate-500 mt-1">Empty custom sections never render in the preview or PDF.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((item, idx) => {
            const isEditing = editingIdx === idx;
            return (
              <div key={idx} className="rounded-xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {item.title || `Entry #${idx + 1}`}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {[item.subtitle, item.date].filter(Boolean).join(' • ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveEntry(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 disabled:opacity-30"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveEntry(idx, 1)}
                      disabled={idx === entries.length - 1}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 disabled:opacity-30"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => startEdit(idx)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100"
                      >
                        <Edit3 className="w-3 h-3" />
                        Edit
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteEntry(idx)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {isEditing && (
                  <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-3">
                    {errMsg && (
                      <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                        {errMsg}
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Entry Title *</label>
                        <input
                          type="text"
                          value={item.title || ''}
                          onChange={(e) => updateEntry(idx, 'title', e.target.value)}
                          placeholder="Title or Heading"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Subtitle / Organization</label>
                        <input
                          type="text"
                          value={item.subtitle || ''}
                          onChange={(e) => updateEntry(idx, 'subtitle', e.target.value)}
                          placeholder="Organization, Conference, or Role"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Date / Period</label>
                        <input
                          type="text"
                          value={item.date || ''}
                          onChange={(e) => updateEntry(idx, 'date', e.target.value)}
                          placeholder="2025"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Description (One bullet per line)</label>
                        <textarea
                          rows={3}
                          value={item.description || ''}
                          onChange={(e) => updateEntry(idx, 'description', e.target.value)}
                          placeholder="Details, outcomes, or bullet points..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => cancelEdit(idx)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEntry(idx)}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Save Entry
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
