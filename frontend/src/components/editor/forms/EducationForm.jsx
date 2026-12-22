import { useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  ChevronUp,
  ChevronDown,
  GraduationCap,
} from 'lucide-react';
import { formatAcademicScore } from '../../../utils/resumeHelpers';
import { parseResumeDate } from '../../../utils/resumeQualityGate';

const INDIAN_QUALIFICATION_GROUPS = [
  {
    group: 'Schooling',
    options: ['Class X (Secondary)', 'Class XII (Senior Secondary / Intermediate)'],
  },
  {
    group: 'Undergraduate',
    options: ['B.Tech', 'B.E.', 'BCA', 'B.Sc.', 'B.Com.', 'BBA', 'BA', 'LLB', "Other Bachelor's Degree"],
  },
  {
    group: 'Postgraduate',
    options: ['M.Tech', 'MCA', 'MBA', 'M.Sc.', 'M.Com.', 'MA', "Other Master's Degree"],
  },
  {
    group: 'Diploma, ITI, Research & Professional',
    options: ['Diploma', 'ITI', 'Ph.D.', 'CA (Chartered Accountant)', 'CS (Company Secretary)', 'CMA'],
  },
];

const QUALIFICATION_SUGGESTIONS = [
  'B.Tech in Computer Science & Engineering',
  'Class XII (Senior Secondary / Intermediate)',
  'Class X (Secondary)',
  'BCA',
];

const EMPTY_EDUCATION_ENTRY = {
  degree: '',
  institution: '',
  startDate: '',
  endDate: '',
  currentlyPursuing: false,
  showScore: false,
  gradingScale: '10.0',
  cgpa: '',
};

/**
 * Compact Education editor supporting unlimited entries, custom qualifications,
 * and an optional per-entry CGPA / Percentage toggle (no location or board fields).
 */
export default function EducationForm({ items = [], onChange, onSaveSection }) {
  const [editingIndex, setEditingIndex] = useState(null);
  const [backupItem, setBackupItem] = useState(null);
  const [validationError, setValidationError] = useState('');

  const startAdd = () => {
    const nextList = [...items, { ...EMPTY_EDUCATION_ENTRY }];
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
    if (!String(entry.degree || '').trim()) {
      setValidationError('Qualification / Degree is required.');
      return;
    }
    if (!String(entry.institution || '').trim()) {
      setValidationError('Institution Name is required.');
      return;
    }

    const startTrim = String(entry.startDate || '').trim();
    const endTrim = String(entry.endDate || '').trim();
    const pursuing = Boolean(
      entry.currentlyPursuing || /^(present|current|ongoing|pursuing)$/i.test(endTrim)
    );
    const currentYear = new Date().getFullYear();

    if (startTrim) {
      const sParsed = parseResumeDate(startTrim);
      if (!sParsed || sParsed.year < 1950 || sParsed.year > currentYear + 2) {
        setValidationError(`Start Year "${startTrim}" is invalid (expected a valid year like 2024).`);
        return;
      }
      if (endTrim && !pursuing) {
        const eParsed = parseResumeDate(endTrim);
        if (!eParsed) {
          setValidationError(`End Year "${endTrim}" is invalid (enter e.g. 2028 or check Currently Pursuing).`);
          return;
        }
        if (!eParsed.isOngoing && sParsed.value > eParsed.value) {
          setValidationError(`Invalid date range: Start (${startTrim}) cannot be after End (${endTrim}).`);
          return;
        }
      } else if (endTrim && pursuing && !/^(present|current|ongoing|pursuing)$/i.test(endTrim)) {
        const eParsed = parseResumeDate(endTrim);
        if (!eParsed || (!eParsed.isOngoing && sParsed.value > eParsed.value)) {
          setValidationError(`Expected graduation year (${endTrim}) cannot be before Start Year (${startTrim}).`);
          return;
        }
      }
    }

    const scoreEnabled = entry.showScore !== undefined ? Boolean(entry.showScore) : Boolean(entry.cgpa?.trim());
    if (scoreEnabled && entry.cgpa?.trim()) {
      const numMatch = String(entry.cgpa).match(/(\d+(?:\.\d+)?)/);
      const num = numMatch ? parseFloat(numMatch[1]) : NaN;
      const scale = entry.gradingScale || (/%/.test(entry.cgpa) ? 'percentage' : '10.0');
      if (
        Number.isNaN(num) ||
        (scale === '10.0' && (num <= 0 || num > 10.0)) ||
        (scale === '4.0' && (num <= 0 || num > 4.0)) ||
        (scale === 'percentage' && (num < 0 || num > 100))
      ) {
        setValidationError(`CGPA / Percentage "${entry.cgpa}" exceeds its declared grading scale (${scale}).`);
        return;
      }
      const formattedScore = formatAcademicScore(entry.cgpa, scale);
      if (formattedScore !== entry.cgpa || (pursuing && !endTrim)) {
        updateField(idx, {
          cgpa: formattedScore,
          endDate: pursuing && !endTrim ? 'Present' : entry.endDate,
          currentlyPursuing: pursuing,
        });
      }
    } else if (pursuing && !endTrim) {
      updateField(idx, { endDate: 'Present', currentlyPursuing: true });
    }

    setEditingIndex(null);
    setBackupItem(null);
    setValidationError('');
    if (onSaveSection) onSaveSection('Education');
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

  const formatSummaryLine = (item) => {
    const inst = String(item?.institution || '').trim();
    const dates = [item?.startDate?.trim(), item?.endDate?.trim()].filter(Boolean).join('–');
    const score =
      (item?.showScore !== undefined ? Boolean(item.showScore) : Boolean(item?.cgpa?.trim())) &&
      item?.cgpa?.trim()
        ? item.cgpa.trim()
        : '';
    return [inst, dates ? `| ${dates}` : '', score ? `• ${score}` : ''].filter(Boolean).join(' ');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
            <GraduationCap className="w-4 h-4 text-blue-600" />
            Education
          </h3>
          <p className="text-xs text-slate-500">
            Compact one-line entries: Qualification, Institution, Years, and optional CGPA / Percentage.
          </p>
        </div>
        <button
          type="button"
          onClick={startAdd}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Education
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-6 text-center">
          <p className="text-sm font-medium text-slate-700">No education entries added yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Add your degree, Class XII, Class X, or any custom qualification.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => {
            const isEditing = editingIndex === idx;
            const scoreEnabled =
              item.showScore !== undefined ? Boolean(item.showScore) : Boolean(item.cgpa?.trim());

            return (
              <div
                key={`edu-form-${idx}`}
                className={`rounded-xl border transition-all ${
                  isEditing
                    ? 'border-blue-300 bg-white shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {item.degree || `Education #${idx + 1}`}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{formatSummaryLine(item)}</p>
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
                      aria-label="Delete entry"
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
                      <div className="sm:col-span-2 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="block text-xs font-semibold text-slate-700">
                            Qualification / Degree <span className="text-rose-600">*</span>
                          </label>
                          <select
                            aria-label="Predefined Indian Qualifications"
                            value=""
                            onChange={(e) => {
                              if (e.target.value) updateField(idx, { degree: e.target.value });
                            }}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="">Quick-select Indian qualification...</option>
                            {INDIAN_QUALIFICATION_GROUPS.map((grp) => (
                              <optgroup key={grp.group} label={grp.group}>
                                {grp.options.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                          </select>
                        </div>
                        <input
                          type="text"
                          value={item.degree || ''}
                          onChange={(e) => updateField(idx, { degree: e.target.value })}
                          placeholder="B.Tech in Computer Science & Engineering, Class XII, or custom qualification"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <div className="flex flex-wrap gap-1">
                          {QUALIFICATION_SUGGESTIONS.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => updateField(idx, { degree: preset })}
                              className="text-[10px] font-medium px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Institution Name <span className="text-rose-600">*</span>
                        </label>
                        <input
                          type="text"
                          value={item.institution || ''}
                          onChange={(e) => updateField(idx, { institution: e.target.value })}
                          placeholder="XYZ University / ABC Senior Secondary School / ABC Public School"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Start Year
                        </label>
                        <input
                          type="text"
                          value={item.startDate || ''}
                          onChange={(e) => updateField(idx, { startDate: e.target.value })}
                          placeholder="2024"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          End Year / Expected Graduation
                        </label>
                        <input
                          type="text"
                          value={item.endDate || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            updateField(idx, {
                              endDate: val,
                              currentlyPursuing: /^(present|current|ongoing|pursuing)$/i.test(val.trim())
                                ? true
                                : Boolean(item.currentlyPursuing),
                            });
                          }}
                          placeholder="2028 or Present"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <label className="mt-1.5 inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={Boolean(
                              item.currentlyPursuing ||
                                /^(present|current|ongoing|pursuing)$/i.test(String(item.endDate || '').trim())
                            )}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              const curEnd = String(item.endDate || '').trim();
                              updateField(idx, {
                                currentlyPursuing: checked,
                                endDate: checked
                                  ? curEnd || 'Present'
                                  : /^(present|current|ongoing|pursuing)$/i.test(curEnd)
                                  ? ''
                                  : curEnd,
                              });
                            }}
                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span>Currently Pursuing</span>
                        </label>
                      </div>
                    </div>

                    {/* Optional CGPA / Percentage Per-Entry Toggle */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
                      <label className="flex items-center justify-between gap-3 cursor-pointer">
                        <div>
                          <span className="text-xs font-semibold text-slate-800 block">
                            Include CGPA / Percentage (Optional)
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Marks appear on the resume only when enabled and filled.
                          </span>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={scoreEnabled}
                          aria-label="Toggle CGPA or Percentage"
                          onClick={() =>
                            updateField(idx, {
                              showScore: !scoreEnabled,
                            })
                          }
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                            scoreEnabled ? 'bg-blue-600' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                              scoreEnabled ? 'translate-x-4.5' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </label>

                      {scoreEnabled && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 border-t border-slate-200/80">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Grading Scale
                            </label>
                            <select
                              value={item.gradingScale || '10.0'}
                              onChange={(e) => updateField(idx, { gradingScale: e.target.value })}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              <option value="10.0">CGPA (10.0 Scale)</option>
                              <option value="4.0">GPA (4.0 Scale)</option>
                              <option value="percentage">Percentage (%)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              CGPA / Percentage (Optional)
                            </label>
                            <input
                              type="text"
                              value={item.cgpa || ''}
                              onChange={(e) => updateField(idx, { cgpa: e.target.value })}
                              onBlur={() => {
                                if (item.cgpa?.trim()) {
                                  updateField(idx, {
                                    cgpa: formatAcademicScore(item.cgpa, item.gradingScale || '10.0'),
                                  });
                                }
                              }}
                              placeholder={
                                item.gradingScale === 'percentage'
                                  ? '92.4%'
                                  : item.gradingScale === '4.0'
                                  ? '3.8 / 4.0'
                                  : '8.9 / 10'
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                        </div>
                      )}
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
