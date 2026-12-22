import { useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  Sparkles,
  SpellCheck,
  Wand2,
  List,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { aiService } from '../../../services/aiService';
import { formatMonthYearConsistent } from '../../../utils/resumeHelpers';
import { useToast } from '../../common/Toast';

/**
 * Reusable dynamic list-section form supporting live preview editing,
 * Add / Edit / Delete / Save per entry, reordering, and inline AI text improvements.
 */
export default function MultiEntrySection({
  title,
  subtitle,
  items = [],
  onChange,
  fields = [],
  emptyItem,
  getSummaryTitle,
  getSummarySubtitle,
  onSaveSection,
  enableProjectAi = false,
  targetRole = '',
}) {
  const { showToast } = useToast();
  const [editingIndex, setEditingIndex] = useState(null); // number | 'new' | null
  const [backupItem, setBackupItem] = useState(null);
  const [aiLoadingField, setAiLoadingField] = useState('');
  const [validationError, setValidationError] = useState('');

  const startAdd = () => {
    const newEntry = { ...emptyItem };
    const nextList = [...items, newEntry];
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

  const handleFieldChange = (idx, key, value) => {
    const next = items.map((item, i) => (i === idx ? { ...item, [key]: value } : item));
    onChange(next);
    setValidationError('');
  };

  const handleSaveEntry = (idx) => {
    const entry = items[idx] || {};
    const missing = fields.find((f) => f.required && !String(entry[f.key] || '').trim());
    if (missing) {
      setValidationError(`${missing.label.replace(' *', '')} is required.`);
      return;
    }
    setEditingIndex(null);
    setBackupItem(null);
    setValidationError('');
    if (onSaveSection) onSaveSection(title);
  };

  const handleCancelEdit = (idx) => {
    if (backupItem) {
      const next = items.map((item, i) => (i === idx ? backupItem : item));
      onChange(next);
    } else {
      // Newly added blank entry cancelled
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

  const handleFormatAsBullets = (idx, fieldKey) => {
    const raw = String(items[idx]?.[fieldKey] || '').trim();
    if (!raw) {
      showToast('Enter text first before converting to bullet lines.', 'info');
      return;
    }
    const bullets = raw
      .split(/\r?\n|(?<=[.!?])\s+/)
      .map((s) => s.replace(/^[\s•\-*]+/, '').trim())
      .filter(Boolean);
    handleFieldChange(idx, fieldKey, bullets.join('\n'));
    showToast(`Formatted ${bullets.length} bullet line(s).`);
  };

  const runAiAction = async (idx, fieldKey, mode) => {
    const item = items[idx] || {};
    const current = item[fieldKey] || '';
    if (!current.trim() && mode !== 'improve-project') {
      showToast('Enter some text first before using AI optimization.', 'info');
      return;
    }
    setAiLoadingField(`${idx}-${fieldKey}-${mode}`);
    try {
      if (mode === 'improve-project') {
        const res = await aiService.improveProject(item, targetRole);
        handleFieldChange(idx, fieldKey, res.improvedDescription);
        showToast('Project bullets strengthened!');
      } else if (mode === 'grammar') {
        const res = await aiService.fixGrammar(current);
        handleFieldChange(idx, fieldKey, res.improvedText);
        showToast('Grammar corrected!');
      } else {
        const res = await aiService.rewriteProfessional(current, 'experience');
        handleFieldChange(idx, fieldKey, res.improvedText);
        showToast('Rewritten with stronger action verbs!');
      }
    } catch (err) {
      showToast(err.message || 'AI optimization failed', 'error');
    } finally {
      setAiLoadingField('');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={startAdd}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Add {title.replace(/s$/, '')}
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-6 text-center">
          <p className="text-sm font-medium text-slate-700">No entries added yet</p>
          <p className="text-xs text-slate-500 mt-1">Click the button above to add your first entry.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => {
            const isEditing = editingIndex === idx;
            return (
              <div
                key={`entry-${idx}`}
                className={`rounded-xl border transition-all ${
                  isEditing ? 'border-blue-300 bg-white shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                {/* Header bar */}
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {getSummaryTitle(item) || `Entry #${idx + 1}`}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{getSummarySubtitle(item)}</p>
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

                {/* Expanded Edit Fields */}
                {isEditing && (
                  <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-3">
                    {validationError && (
                      <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                        {validationError}
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {fields.map((field) => (
                        <div key={field.key} className={field.fullWidth ? 'sm:col-span-2' : ''}>
                          <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                            <label className="text-xs font-semibold text-slate-700">{field.label}</label>
                            {field.aiAssist && (
                              <div className="flex flex-wrap items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleFormatAsBullets(idx, field.key)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium hover:bg-slate-200"
                                  title="Split sentences into bullet lines"
                                >
                                  <List className="w-3 h-3" />
                                  Bullets
                                </button>
                                {enableProjectAi && (
                                  <button
                                    type="button"
                                    onClick={() => runAiAction(idx, field.key, 'improve-project')}
                                    disabled={Boolean(aiLoadingField)}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold hover:bg-indigo-100"
                                  >
                                    <Sparkles className="w-3 h-3" />
                                    {aiLoadingField === `${idx}-${field.key}-improve-project`
                                      ? 'Improving...'
                                      : 'AI Bullets'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => runAiAction(idx, field.key, 'grammar')}
                                  disabled={Boolean(aiLoadingField)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium hover:bg-slate-200"
                                >
                                  <SpellCheck className="w-3 h-3" />
                                  Grammar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => runAiAction(idx, field.key, 'rewrite')}
                                  disabled={Boolean(aiLoadingField)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium hover:bg-slate-200"
                                >
                                  <Wand2 className="w-3 h-3" />
                                  Action Verbs
                                </button>
                              </div>
                            )}
                          </div>

                          {field.type === 'textarea' ? (
                            <textarea
                              rows={field.rows || 3}
                              value={item[field.key] || ''}
                              onChange={(e) => handleFieldChange(idx, field.key, e.target.value)}
                              placeholder={field.placeholder}
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          ) : field.type === 'select' ? (
                            <select
                              value={item[field.key] || ''}
                              onChange={(e) => handleFieldChange(idx, field.key, e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                              {field.options.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type={field.type || 'text'}
                              value={item[field.key] || ''}
                              onChange={(e) => handleFieldChange(idx, field.key, e.target.value)}
                              onBlur={() => {
                                if (field.formatMonthYearOnBlur && item[field.key]?.trim()) {
                                  handleFieldChange(
                                    idx,
                                    field.key,
                                    formatMonthYearConsistent(item[field.key])
                                  );
                                }
                              }}
                              placeholder={field.placeholder}
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => handleCancelEdit(idx)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEntry(idx)}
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
