import { useState } from 'react';
import {
  User,
  FileText,
  GraduationCap,
  Code2,
  FolderGit2,
  Briefcase,
  Award,
  Trophy,
  Building2,
  Languages,
  HeartHandshake,
  BookOpen,
  Compass,
  Microscope,
  Sparkles,
  Users,
  FileCheck,
  Eye,
  EyeOff,
  Plus,
  X,
} from 'lucide-react';
import {
  CORE_SECTION_KEYS,
  OPTIONAL_SECTION_CATALOG,
  SECTION_LABELS,
} from '../../constants/defaultResume';

const SECTION_ICONS = {
  personal: User,
  summary: FileText,
  education: GraduationCap,
  skills: Code2,
  projects: FolderGit2,
  experience: Briefcase,
  internships: Building2,
  certifications: Award,
  achievements: Trophy,
  languages: Languages,
  volunteer: HeartHandshake,
  publications: BookOpen,
  coursework: GraduationCap,
  leadership: Compass,
  awards: Trophy,
  research: Microscope,
  hobbies: Sparkles,
  memberships: Users,
  references: FileCheck,
};

export default function SectionTabs({
  activeSection,
  onSelectSection,
  hiddenSections = [],
  onToggleHidden,
  activeOptionalSections = [],
  customSections = [],
  onAddOptionalSection,
  onRemoveOptionalSection,
}) {
  const [addMenuOpen, setAddMenuOpen] = useState(false);

  const coreItems = CORE_SECTION_KEYS.map((key) => ({
    key,
    label: key === 'personal' ? 'Personal' : SECTION_LABELS[key],
    icon: SECTION_ICONS[key] || FileText,
    required: key === 'personal',
  }));

  const availableOptionalCatalog = OPTIONAL_SECTION_CATALOG.filter(
    (opt) => opt.isCustom || !activeOptionalSections.includes(opt.key)
  );

  return (
    <div className="space-y-3">
      {/* CORE SECTIONS */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            CORE INFORMATION
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {coreItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.key;
            const isHidden = hiddenSections.includes(item.key);

            return (
              <div key={item.key} className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => onSelectSection(item.key)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold transition-colors border ${
                    !item.required ? 'rounded-l-lg border-r-0' : 'rounded-lg'
                  } ${
                    active
                      ? 'bg-blue-600 text-white border-blue-600'
                      : isHidden
                      ? 'bg-slate-100 text-slate-400 border-slate-200'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
                {!item.required && (
                  <button
                    type="button"
                    onClick={() => onToggleHidden(item.key)}
                    title={`${isHidden ? 'Show' : 'Hide'} ${SECTION_LABELS[item.key]}`}
                    className={`px-1.5 py-1.5 rounded-r-lg border text-xs transition-colors ${
                      active
                        ? 'bg-blue-700 text-blue-100 border-blue-600 hover:text-white'
                        : isHidden
                        ? 'bg-slate-100 text-slate-400 border-slate-200 hover:text-slate-700'
                        : 'bg-white text-slate-400 border-slate-200 hover:text-slate-700'
                    }`}
                  >
                    {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ADDITIONAL SECTIONS */}
      <div className="pt-2 border-t border-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            ADDITIONAL INFORMATION
          </span>
          <div className="flex items-center gap-1.5">
            {!activeOptionalSections.includes('experience') && (
              <button
                type="button"
                onClick={() => onAddOptionalSection('experience')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-3 h-3" />
                + Add Experience
              </button>
            )}
            <button
              type="button"
              onClick={() => setAddMenuOpen((o) => !o)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-900 text-white hover:bg-blue-600 transition-colors"
            >
              <Plus className="w-3 h-3" />
              + Add Section
            </button>
          </div>
        </div>

        {addMenuOpen && (
          <div className="mb-2.5 rounded-xl border border-blue-200 bg-blue-50/50 p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">Add Optional Resume Section</span>
              <button
                type="button"
                onClick={() => setAddMenuOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-48 overflow-y-auto">
              {availableOptionalCatalog.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => {
                    onAddOptionalSection(opt.key);
                    setAddMenuOpen(false);
                  }}
                  className="text-left px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50 text-[11px] font-semibold text-slate-700"
                >
                  + {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {activeOptionalSections.length === 0 && customSections.length === 0 ? (
          <p className="text-[11px] text-slate-400">
            Optional sections (Work Experience, Internships, Certifications, Publications, Custom Sections) appear here when added.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {activeOptionalSections.map((key) => {
              const Icon = SECTION_ICONS[key] || FileText;
              const active = activeSection === key;
              const isHidden = hiddenSections.includes(key);
              return (
                <div key={key} className="inline-flex items-center">
                  <button
                    type="button"
                    onClick={() => onSelectSection(key)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-l-lg border border-r-0 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-blue-600 text-white border-blue-600'
                        : isHidden
                        ? 'bg-slate-100 text-slate-400 border-slate-200'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{SECTION_LABELS[key] || key}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleHidden(key)}
                    title={isHidden ? 'Show section' : 'Hide section'}
                    className={`px-1.5 py-1.5 border border-r-0 text-xs ${
                      active
                        ? 'bg-blue-700 text-blue-100 border-blue-600 hover:text-white'
                        : 'bg-white text-slate-400 border-slate-200 hover:text-slate-700'
                    }`}
                  >
                    {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveOptionalSection(key, false)}
                    title="Remove optional section"
                    className={`px-1.5 py-1.5 rounded-r-lg border text-xs ${
                      active
                        ? 'bg-blue-700 text-blue-100 border-blue-600 hover:text-rose-200'
                        : 'bg-white text-slate-400 border-slate-200 hover:text-rose-600'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}

            {customSections.map((cs) => {
              const active = activeSection === cs.id;
              const isHidden = hiddenSections.includes(cs.id);
              return (
                <div key={cs.id} className="inline-flex items-center">
                  <button
                    type="button"
                    onClick={() => onSelectSection(cs.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-l-lg border border-r-0 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : isHidden
                        ? 'bg-slate-100 text-slate-400 border-slate-200'
                        : 'bg-indigo-50/70 text-indigo-900 border-indigo-200 hover:bg-indigo-100'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span className="max-w-[120px] truncate">{cs.title || 'Custom Section'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleHidden(cs.id)}
                    title={isHidden ? 'Show section' : 'Hide section'}
                    className={`px-1.5 py-1.5 border border-r-0 text-xs ${
                      active
                        ? 'bg-indigo-700 text-indigo-100 border-indigo-600 hover:text-white'
                        : 'bg-white text-slate-400 border-indigo-200 hover:text-slate-700'
                    }`}
                  >
                    {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveOptionalSection(cs.id, true)}
                    title="Delete custom section"
                    className={`px-1.5 py-1.5 rounded-r-lg border text-xs ${
                      active
                        ? 'bg-indigo-700 text-indigo-100 border-indigo-600 hover:text-rose-200'
                        : 'bg-white text-slate-400 border-indigo-200 hover:text-rose-600'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
