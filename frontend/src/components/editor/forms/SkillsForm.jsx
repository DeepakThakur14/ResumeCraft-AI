import { useState } from 'react';
import { Plus, X, Check, Trash2, FolderPlus, AlertCircle } from 'lucide-react';
import { TECHNICAL_SKILL_CATEGORIES } from '../../../constants/defaultResume';

const QUICK_SUGGESTIONS = {
  programmingLanguages: ['JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'SQL', 'Go'],
  frontend: ['React.js', 'HTML5', 'CSS3', 'Tailwind CSS', 'Next.js', 'Redux'],
  backend: ['Node.js', 'Express.js', 'REST APIs', 'GraphQL', 'Spring Boot', 'FastAPI'],
  databases: ['MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'Snowflake'],
  frameworks: ['React.js', 'Express.js', 'Django', 'PyTorch', 'Spring Boot'],
  cloud: ['AWS', 'Google Cloud', 'Azure', 'Docker', 'Kubernetes'],
  dataScience: ['Pandas', 'NumPy', 'Tableau', 'Power BI', 'Statistics'],
  aiml: ['Scikit-Learn', 'PyTorch', 'TensorFlow', 'NLP', 'LangChain'],
  tools: ['Git', 'GitHub', 'VS Code', 'Postman', 'Linux', 'Figma'],
  coreSubjects: ['Data Structures & Algorithms', 'System Design', 'DBMS', 'OOP', 'Operating Systems'],
};

function collectAllSkillSet(data = {}) {
  const existing = new Set();
  for (const [k, v] of Object.entries(data || {})) {
    if (k === 'customCategories') continue;
    if (Array.isArray(v)) {
      v.forEach((s) => {
        const cleaned = String(s || '').trim().toLowerCase();
        if (cleaned) existing.add(cleaned);
      });
    }
  }
  (data?.customCategories || []).forEach((cc) => {
    (cc?.items || []).forEach((s) => {
      const cleaned = String(s || '').trim().toLowerCase();
      if (cleaned) existing.add(cleaned);
    });
  });
  return existing;
}

export default function SkillsForm({ data = {}, onChange, onSaveSection }) {
  const [inputs, setInputs] = useState({});
  const [customInputs, setCustomInputs] = useState({});
  const [newCategoryLabel, setNewCategoryLabel] = useState('');
  const [dupNotice, setDupNotice] = useState('');

  const customCategories = Array.isArray(data.customCategories) ? data.customCategories : [];
  const allExisting = collectAllSkillSet(data);

  const addSkill = (categoryKey, rawValue) => {
    const tokens = String(rawValue || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!tokens.length) return;
    const existing = Array.isArray(data[categoryKey]) ? data[categoryKey] : [];
    const merged = [...existing];
    const skipped = [];

    tokens.forEach((t) => {
      const low = t.toLowerCase();
      if (allExisting.has(low) || merged.some((m) => m.toLowerCase() === low)) {
        skipped.push(t);
      } else {
        merged.push(t);
        allExisting.add(low);
      }
    });

    setDupNotice(
      skipped.length > 0 ? `Skipped duplicate skill(s) already listed: ${skipped.join(', ')}` : ''
    );
    onChange({ ...data, [categoryKey]: merged });
    setInputs((prev) => ({ ...prev, [categoryKey]: '' }));
  };

  const removeSkill = (categoryKey, index) => {
    const existing = Array.isArray(data[categoryKey]) ? data[categoryKey] : [];
    setDupNotice('');
    onChange({
      ...data,
      [categoryKey]: existing.filter((_, idx) => idx !== index),
    });
  };

  const addCustomCategory = () => {
    const label = newCategoryLabel.trim();
    if (!label) return;
    const alreadyExists =
      TECHNICAL_SKILL_CATEGORIES.some((c) => c.label.toLowerCase() === label.toLowerCase()) ||
      customCategories.some((c) => (c.label || '').trim().toLowerCase() === label.toLowerCase());
    if (alreadyExists) {
      setDupNotice(`Category "${label}" already exists.`);
      return;
    }
    const nextCat = {
      id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      label,
      items: [],
    };
    onChange({ ...data, customCategories: [...customCategories, nextCat] });
    setNewCategoryLabel('');
    setDupNotice('');
  };

  const updateCustomCategoryLabel = (id, label) => {
    onChange({
      ...data,
      customCategories: customCategories.map((c) => (c.id === id ? { ...c, label } : c)),
    });
  };

  const removeCustomCategory = (id) => {
    onChange({
      ...data,
      customCategories: customCategories.filter((c) => c.id !== id),
    });
  };

  const addSkillToCustomCategory = (catId, rawValue) => {
    const tokens = String(rawValue || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!tokens.length) return;
    const skipped = [];
    const nextCats = customCategories.map((c) => {
      if (c.id !== catId) return c;
      const merged = [...(c.items || [])];
      tokens.forEach((t) => {
        const low = t.toLowerCase();
        if (allExisting.has(low) || merged.some((m) => m.toLowerCase() === low)) {
          skipped.push(t);
        } else {
          merged.push(t);
          allExisting.add(low);
        }
      });
      return { ...c, items: merged };
    });
    setDupNotice(
      skipped.length > 0 ? `Skipped duplicate skill(s) already listed: ${skipped.join(', ')}` : ''
    );
    onChange({ ...data, customCategories: nextCats });
    setCustomInputs((prev) => ({ ...prev, [catId]: '' }));
  };

  const removeSkillFromCustomCategory = (catId, index) => {
    setDupNotice('');
    onChange({
      ...data,
      customCategories: customCategories.map((c) =>
        c.id === catId ? { ...c, items: (c.items || []).filter((_, idx) => idx !== index) } : c
      ),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">Technical & Core Skills</h3>
          <p className="text-xs text-slate-500">
            Add comma-separated skills, prevent duplicates across categories, or add custom skill groups.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSaveSection && onSaveSection('Technical Skills')}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
        >
          <Check className="w-3.5 h-3.5" />
          Save Section
        </button>
      </div>

      {dupNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>{dupNotice}</span>
        </div>
      )}

      <div className="space-y-4">
        {TECHNICAL_SKILL_CATEGORIES.map((cat) => {
          const items = Array.isArray(data[cat.key]) ? data[cat.key] : [];
          const suggestions = (QUICK_SUGGESTIONS[cat.key] || []).filter(
            (s) => !allExisting.has(s.toLowerCase())
          );

          return (
            <div key={cat.key} className="rounded-xl border border-slate-200 p-4 bg-white space-y-2.5">
              <label className="block text-xs font-bold text-slate-800">{cat.label}</label>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={inputs[cat.key] || ''}
                  onChange={(e) => setInputs((prev) => ({ ...prev, [cat.key]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkill(cat.key, inputs[cat.key]);
                    }
                  }}
                  placeholder={`Add ${cat.label.toLowerCase()}...`}
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => addSkill(cat.key, inputs[cat.key])}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-blue-600 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>

              {items.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {items.map((skill, idx) => (
                    <span
                      key={`${skill}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 border border-blue-200/80 text-xs font-medium"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => removeSkill(cat.key, idx)}
                        className="text-blue-500 hover:text-rose-600"
                        aria-label={`Remove ${skill}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {suggestions.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] text-slate-400 mr-1">Quick add:</span>
                  {suggestions.slice(0, 5).map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => addSkill(cat.key, sug)}
                      className="text-[11px] px-2 py-0.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100"
                    >
                      + {sug}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* Custom Skill Categories */}
        {customCategories.map((cat) => (
          <div key={cat.id} className="rounded-xl border border-indigo-200 p-4 bg-white space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={cat.label}
                onChange={(e) => updateCustomCategoryLabel(cat.id, e.target.value)}
                aria-label="Custom skill category name"
                className="text-xs font-bold text-slate-900 px-2 py-1 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 flex-1"
              />
              <button
                type="button"
                onClick={() => removeCustomCategory(cat.id)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                title="Delete category"
                aria-label="Delete custom skill category"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customInputs[cat.id] || ''}
                onChange={(e) => setCustomInputs((prev) => ({ ...prev, [cat.id]: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkillToCustomCategory(cat.id, customInputs[cat.id]);
                  }
                }}
                placeholder={`Add skills to ${cat.label || 'category'}...`}
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={() => addSkillToCustomCategory(cat.id, customInputs[cat.id])}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-blue-600 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
            {(cat.items || []).length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {cat.items.map((skill, idx) => (
                  <span
                    key={`${skill}-${idx}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-medium"
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => removeSkillFromCustomCategory(cat.id, idx)}
                      className="text-indigo-500 hover:text-rose-600"
                      aria-label={`Remove ${skill}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}

        {/* Add Custom Skill Category */}
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 space-y-2">
          <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <FolderPlus className="w-3.5 h-3.5 text-blue-600" />
            Add Custom Skill Category
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newCategoryLabel}
              onChange={(e) => setNewCategoryLabel(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomCategory();
                }
              }}
              placeholder="e.g. Testing & QA, Embedded Systems, Mobile Dev"
              className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={addCustomCategory}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Category
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
