import { useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  ChevronUp,
  ChevronDown,
  Eye,
  EyeOff,
  SpellCheck,
  Wand2,
  Briefcase,
} from 'lucide-react';
import { aiService } from '../../../services/aiService';
import { useToast } from '../../common/Toast';

const EMPTY_EXPERIENCE_ENTRY = {
  jobTitle: '',
  company: '',
  employmentType: 'Full-time',
  location: '',
  startDate: '',
  endDate: '',
  currentlyWorking: false,
  responsibilities: '',
  achievements: '',
  technologiesUsed: '',
  hidden: false,
};

/**
 * Optional Work Experience editor supporting multiple entries,
 * Edit / Delete / Hide / Reorder per entry, Currently Working toggle, and AI writing tools.
 */
export default function ExperienceForm({ items = [], onChange, onSaveSection }) {
  const { showToast } = useToast();
  const [editingIndex, setEditingIndex] = useState(null);
  const [backupItem, setBackupItem] = useState(null);
  const [aiLoadingField, setAiLoadingField] = useState('');
  const [validationError, setValidationError] = useState('');

  const startAdd = () => {
    const nextList = [...items, { ...EMPTY_EXPERIENCE_ENTRY }];
    onChange(nextList);
    setBackupItem(null);
    setEditingIndex(nextList.length - 1);
    setValidationError('');
  };

  const startEdit = (idx) => {
    setBackupItem({ ...items[idx] });
    setEditingIndex(idx);
    setValidationError('');
  };

  const updateField = (idx, patch) => {
    onChange(items.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
    setValidationError('');
  };

  const handleSaveEntry = (idx) => {
    const entry = items[idx] || {};
    if (!String(entry.jobTitle || '').trim()) {
      setValidationError('Job Title is required.');
      return;
    }
    if (!String(entry.company || '').trim()) {
      setValidationError('Company Name is required.');
      return;
    }
    setEditingIndex(null);
    setBackupItem(null);
    setValidationError('');
    if (onSaveSection) onSaveSection('Work Experience');
  };

  const handleCancelEdit = (idx) => {
    if (backupItem) {
      onChange(items.map((item, i) => (i === idx ? backupItem : item)));
    } else {
      onChange(items.filter((_, i) => i !== idx));
    }
    setEditingIndex(null);
    setBackupItem(null);
    setValidationError('');
  };

  const handleDelete = (idx) => {
    onChange(items.filter((_, i) => i !== idx));
    if (editingIndex === idx) {
      setEditingIndex(null);
      setBackupItem(null);
    } else if (typeof editingIndex === 'number' && editingIndex > idx) {
      setEditingIndex(editingIndex - 1);
    }
  };

  const moveItem = (idx, direction) => {
    const target = idx + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  };

  const toggleHidden = (idx) => {
    const nextHidden = !items[idx]?.hidden;
    updateField(idx, { hidden: nextHidden });
  };

  const runAiAction = async (idx, fieldKey, mode) => {
    const current = items[idx]?.[fieldKey] || '';
    if (!current.trim()) {
      showToast('Enter some text first before using AI optimization.', 'info');
      return;
    }
    setAiLoadingField(`${idx}-${fieldKey}-${mode}`);
    try {
      const res =
        mode === 'grammar'
          ? await aiService.fixGrammar(current)
          : await aiService.rewriteProfessional(current, 'experience');
      updateField(idx, { [fieldKey]: res.improvedText });
      showToast(mode === 'grammar' ? 'Grammar corrected!' : 'Rewritten with stronger action verbs!');
    } catch (err) {
      showToast(err.message || 'AI optimization failed', 'error');
    } finally {
      setAiLoadingField('');
    }
  };

  const formatSummarySubtitle = (item) => {
    const endLabel = item.currentlyWorking ? 'Present' : item.endDate;
    const dates = [item.startDate, endLabel].filter(Boolean).join(' – ');
    return [item.company, item.location, dates].filter(Boolean).join(' • ');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
            <Briefcase className="w-4 h-4 text-blue-600" />
            Work Experience <span className="text-xs font-normal text-slate-400">(Optional)</span>
          </h3>
          <p className="text-xs text-slate-500">
            Optional for students and freshers. Leave blank to keep this section hidden without ATS penalty.
          </p>
        </div>
        <button
          type="button"
          onClick={startAdd}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          + Add Experience
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-6 text-center">
          <p className="text-sm font-medium text-slate-700">No work experience entries added</p>
          <p className="text-xs text-slate-500 mt-1">
            Students and freshers do not need work experience — empty sections never appear on the resume.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => {
            const isEditing = editingIndex === idx;
            return (
              <div
                key={`exp-form-${idx}`}
                className={`rounded-xl border transition-all ${
                  item.hidden
                    ? 'border-slate-200 bg-slate-50/70 opacity-75'
                    : isEditing
                    ? 'border-blue-300 bg-white shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {item.jobTitle || `Experience #${idx + 1}`}
                      </p>
                      {item.hidden && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">
                          Hidden
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate">{formatSummarySubtitle(item)}</p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30"
                      title="Move up"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === items.length - 1}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30"
                      title="Move down"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleHidden(idx)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                      title={item.hidden ? 'Show entry in resume' : 'Hide entry from resume'}
                      aria-label={item.hidden ? 'Show experience entry' : 'Hide experience entry'}
                    >
                      {item.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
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
                      onClick={() => handleDelete(idx)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Delete entry"
                      aria-label="Delete experience entry"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {isEditing && (
                  <div className="px-4 pb-4 pt-3 border-t border-slate-100 space-y-3">
                    {validationError && (
                      <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                        {validationError}
                      </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Job Title <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="text"
                          value={item.jobTitle || ''}
                          onChange={(e) => updateField(idx, { jobTitle: e.target.value })}
                          placeholder="Full Stack Developer"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Company Name <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="text"
                          value={item.company || ''}
                          onChange={(e) => updateField(idx, { company: e.target.value })}
                          placeholder="NexaCloud Systems"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Employment Type
                        </label>
                        <select
                          value={item.employmentType || 'Full-time'}
                          onChange={(e) => updateField(idx, { employmentType: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="Full-time">Full-time</option>
                          <option value="Part-time">Part-time</option>
                          <option value="Internship">Internship</option>
                          <option value="Contract">Contract</option>
                          <option value="Freelance">Freelance</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Location <span className="text-[11px] font-normal text-slate-400">(Optional)</span>
                        </label>
                        <input
                          type="text"
                          value={item.location || ''}
                          onChange={(e) => updateField(idx, { location: e.target.value })}
                          placeholder="Bengaluru, India or Remote"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Start Date
                        </label>
                        <input
                          type="text"
                          value={item.startDate || ''}
                          onChange={(e) => updateField(idx, { startDate: e.target.value })}
                          placeholder="Jun 2024"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          End Date
                        </label>
                        <input
                          type="text"
                          value={item.currentlyWorking ? 'Present' : item.endDate || ''}
                          disabled={Boolean(item.currentlyWorking)}
                          onChange={(e) => updateField(idx, { endDate: e.target.value })}
                          placeholder="Present or Dec 2025"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={Boolean(item.currentlyWorking)}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              updateField(idx, {
                                currentlyWorking: checked,
                                endDate: checked ? 'Present' : item.endDate === 'Present' ? '' : item.endDate,
                              });
                            }}
                            className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                          Currently Working here
                        </label>
                      </div>

                      <div className="sm:col-span-2">
                        <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                          <label className="text-xs font-semibold text-slate-700">Responsibilities</label>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => runAiAction(idx, 'responsibilities', 'grammar')}
                              disabled={Boolean(aiLoadingField)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium hover:bg-slate-200"
                            >
                              <SpellCheck className="w-3 h-3" />
                              {aiLoadingField === `${idx}-responsibilities-grammar` ? 'Fixing...' : 'Fix Grammar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => runAiAction(idx, 'responsibilities', 'rewrite')}
                              disabled={Boolean(aiLoadingField)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-semibold hover:bg-blue-100"
                            >
                              <Wand2 className="w-3 h-3" />
                              {aiLoadingField === `${idx}-responsibilities-rewrite` ? 'Polishing...' : 'Strong Verbs'}
                            </button>
                          </div>
                        </div>
                        <textarea
                          rows={3}
                          value={item.responsibilities || ''}
                          onChange={(e) => updateField(idx, { responsibilities: e.target.value })}
                          placeholder="Engineered REST APIs and microservices in Node.js..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                          <label className="text-xs font-semibold text-slate-700">Key Achievements</label>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => runAiAction(idx, 'achievements', 'grammar')}
                              disabled={Boolean(aiLoadingField)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium hover:bg-slate-200"
                            >
                              <SpellCheck className="w-3 h-3" />
                              {aiLoadingField === `${idx}-achievements-grammar` ? 'Fixing...' : 'Fix Grammar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => runAiAction(idx, 'achievements', 'rewrite')}
                              disabled={Boolean(aiLoadingField)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-semibold hover:bg-blue-100"
                            >
                              <Wand2 className="w-3 h-3" />
                              {aiLoadingField === `${idx}-achievements-rewrite` ? 'Polishing...' : 'Strong Verbs'}
                            </button>
                          </div>
                        </div>
                        <textarea
                          rows={2}
                          value={item.achievements || ''}
                          onChange={(e) => updateField(idx, { achievements: e.target.value })}
                          placeholder="Reduced API p95 latency by 38% across 1M daily requests..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Technologies Used
                        </label>
                        <input
                          type="text"
                          value={item.technologiesUsed || ''}
                          onChange={(e) => updateField(idx, { technologiesUsed: e.target.value })}
                          placeholder="React, Node.js, PostgreSQL, Docker"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleCancelEdit(idx)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEntry(idx)}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800"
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
