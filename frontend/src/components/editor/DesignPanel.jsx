import { RotateCcw, ArrowUp, ArrowDown, Eye, EyeOff, Palette } from 'lucide-react';
import {
  COLOR_PALETTES,
  DEFAULT_DESIGN_SETTINGS,
  DEFAULT_SECTION_ORDER,
  FONT_OPTIONS,
  SECTION_LABELS,
} from '../../constants/defaultResume';

export default function DesignPanel({ settings = {}, customSections = [], onChange, onResetDesign }) {
  const merged = { ...DEFAULT_DESIGN_SETTINGS, ...settings };
  const customMap = new Map((customSections || []).map((cs) => [cs.id, cs.title || 'Custom Section']));
  const activeOpt = new Set(merged.activeOptionalSections || []);
  const coreOrderKeys = new Set(['summary', 'education', 'skills', 'projects']);
  const sectionOrder =
    Array.isArray(merged.sectionOrder) && merged.sectionOrder.length > 0
      ? merged.sectionOrder.filter(
          (k) => coreOrderKeys.has(k) || activeOpt.has(k) || customMap.has(k)
        )
      : [...DEFAULT_SECTION_ORDER];
  const hiddenSections = Array.isArray(merged.hiddenSections) ? merged.hiddenSections : [];

  const update = (patch) => {
    onChange({ ...merged, ...patch });
  };

  const moveSection = (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= sectionOrder.length) return;
    const next = [...sectionOrder];
    [next[index], next[target]] = [next[target], next[index]];
    const rest = DEFAULT_SECTION_ORDER.filter((k) => !next.includes(k));
    update({ sectionOrder: [...next, ...rest] });
  };

  const toggleVisibility = (sectionKey) => {
    const isHidden = hiddenSections.includes(sectionKey);
    const next = isHidden
      ? hiddenSections.filter((k) => k !== sectionKey)
      : [...hiddenSections, sectionKey];
    update({ hiddenSections: next });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900">Resume Design & Layout</h3>
          <p className="text-xs text-slate-500">Bounded typography & spacing keep your A4 layout crisp.</p>
        </div>
        <button
          type="button"
          onClick={onResetDesign}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Design
        </button>
      </div>

      {/* Predefined Color Palettes */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
          <Palette className="w-3.5 h-3.5 text-blue-600" />
          Professional Color Combinations
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {COLOR_PALETTES.map((palette) => {
            const active =
              merged.primaryColor.toLowerCase() === palette.primaryColor.toLowerCase() &&
              merged.headingColor.toLowerCase() === palette.headingColor.toLowerCase();
            return (
              <button
                key={palette.name}
                type="button"
                onClick={() =>
                  update({
                    primaryColor: palette.primaryColor,
                    headingColor: palette.headingColor,
                    textColor: palette.textColor,
                  })
                }
                className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                  active
                    ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-500'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center -space-x-1 shrink-0">
                  <span
                    className="w-4 h-4 rounded-full border border-white shadow-sm"
                    style={{ backgroundColor: palette.primaryColor }}
                  />
                  <span
                    className="w-4 h-4 rounded-full border border-white shadow-sm"
                    style={{ backgroundColor: palette.headingColor }}
                  />
                  <span
                    className="w-4 h-4 rounded-full border border-white shadow-sm"
                    style={{ backgroundColor: palette.textColor }}
                  />
                </div>
                <span className="text-xs font-medium text-slate-700 truncate">{palette.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Colors */}
      <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl border border-slate-200 bg-white">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">Primary Color</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={merged.primaryColor}
              onChange={(e) => update({ primaryColor: e.target.value })}
              className="w-8 h-8 rounded border border-slate-200 cursor-pointer p-0"
            />
            <span className="text-[11px] font-mono text-slate-500 uppercase">{merged.primaryColor}</span>
          </div>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">Heading Color</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={merged.headingColor}
              onChange={(e) => update({ headingColor: e.target.value })}
              className="w-8 h-8 rounded border border-slate-200 cursor-pointer p-0"
            />
            <span className="text-[11px] font-mono text-slate-500 uppercase">{merged.headingColor}</span>
          </div>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">Text Color</label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={merged.textColor}
              onChange={(e) => update({ textColor: e.target.value })}
              className="w-8 h-8 rounded border border-slate-200 cursor-pointer p-0"
            />
            <span className="text-[11px] font-mono text-slate-500 uppercase">{merged.textColor}</span>
          </div>
        </div>
      </div>

      {/* Header & Skills Format Modes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl border border-slate-200 bg-white">
        <div>
          <label htmlFor="design-header-style" className="block text-xs font-semibold text-slate-700 mb-1.5">
            Contact Header Style
          </label>
          <select
            id="design-header-style"
            value={merged.headerStyle || 'auto'}
            onChange={(e) => update({ headerStyle: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="auto">Template Default</option>
            <option value="icons">Icon-Based Header</option>
            <option value="plain">ATS Plain-Text Header (No Icons)</option>
          </select>
        </div>

        <div>
          <label htmlFor="design-skills-style" className="block text-xs font-semibold text-slate-700 mb-1.5">
            Technical Skills Format
          </label>
          <select
            id="design-skills-style"
            value={merged.skillsStyle || 'auto'}
            onChange={(e) => update({ skillsStyle: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="auto">Template Default</option>
            <option value="inline">ATS Plain Text (Category: Skill 1, Skill 2)</option>
            <option value="pills">Visual Skill Tags (Pills)</option>
            <option value="grid">Structured Cards Grid</option>
          </select>
        </div>
      </div>

      {/* Typography & Spacing Sliders (Bounded to prevent layout breaks) */}
      <div className="space-y-4 p-4 rounded-xl border border-slate-200 bg-white">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Font Family</label>
          <select
            value={merged.fontFamily}
            onChange={(e) => update({ fontFamily: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {FONT_OPTIONS.map((font) => (
              <option key={font.value} value={font.value}>
                {font.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
              <span>Font Size</span>
              <span className="text-blue-600 tabular-nums">{merged.fontSize} pt</span>
            </div>
            <input
              type="range"
              min="9"
              max="12.5"
              step="0.5"
              value={merged.fontSize}
              onChange={(e) => update({ fontSize: parseFloat(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
              <span>Line Spacing</span>
              <span className="text-blue-600 tabular-nums">{merged.lineSpacing}</span>
            </div>
            <input
              type="range"
              min="1.2"
              max="1.75"
              step="0.05"
              value={merged.lineSpacing}
              onChange={(e) => update({ lineSpacing: parseFloat(e.target.value) })}
              className="w-full accent-blue-600"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
              <span>Section Spacing</span>
              <span className="text-blue-600 tabular-nums">{merged.sectionSpacing} px</span>
            </div>
            <input
              type="range"
              min="8"
              max="24"
              step="2"
              value={merged.sectionSpacing}
              onChange={(e) => update({ sectionSpacing: parseInt(e.target.value, 10) })}
              className="w-full accent-blue-600"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
              <span>Page Margins</span>
              <span className="text-blue-600 tabular-nums">{merged.pageMargin} mm</span>
            </div>
            <input
              type="range"
              min="10"
              max="22"
              step="1"
              value={merged.pageMargin}
              onChange={(e) => update({ pageMargin: parseInt(e.target.value, 10) })}
              className="w-full accent-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Section Order & Visibility */}
      <div className="space-y-2.5">
        <div>
          <h4 className="text-xs font-bold text-slate-800">Section Order & Visibility</h4>
          <p className="text-[11px] text-slate-500">Reorder resume sections or hide optional ones.</p>
        </div>
        <div className="space-y-1.5">
          {sectionOrder.map((key, idx) => {
            const isHidden = hiddenSections.includes(key);
            return (
              <div
                key={key}
                className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs ${
                  isHidden ? 'border-slate-200 bg-slate-50 text-slate-400' : 'border-slate-200 bg-white text-slate-800'
                }`}
              >
                <span className="font-semibold">{customMap.get(key) || SECTION_LABELS[key] || key}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => toggleVisibility(key)}
                    className={`p-1.5 rounded-lg transition-colors ${
                      isHidden
                        ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-200'
                        : 'text-emerald-600 hover:bg-emerald-50'
                    }`}
                    title={isHidden ? 'Show section' : 'Hide section'}
                  >
                    {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-30"
                    title="Move up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(idx, 1)}
                    disabled={idx === sectionOrder.length - 1}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-30"
                    title="Move down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
