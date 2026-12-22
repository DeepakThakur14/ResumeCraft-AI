import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  Download,
  Printer,
  LayoutTemplate,
  Sparkles,
  Check,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { getTemplateBySlug } from '../../constants/templates';

export default function EditorToolbar({
  resume,
  onTitleChange,
  onOpenTemplates,
  onSave,
  onCheckQuality,
  onDownloadPdf,
  onPrint,
  saving,
  exporting,
  hasUnsavedChanges,
  isAuthenticated,
  onOpenAiTab,
}) {
  const currentTpl = getTemplateBySlug(resume?.templateSlug);

  return (
    <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
      {/* Left: Back + Title */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <Link
          to={isAuthenticated ? '/dashboard' : '/'}
          className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 shrink-0"
          title={isAuthenticated ? 'Back to Dashboard' : 'Back to Home'}
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>

        <div className="min-w-0 flex-1 max-w-xs">
          <input
            type="text"
            value={resume?.title || ''}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="Untitled Resume"
            aria-label="Resume name"
            className="w-full px-2.5 py-1 rounded-lg border border-transparent hover:border-slate-200 focus:border-blue-500 focus:bg-slate-50/50 text-sm font-bold text-slate-900 focus:outline-none truncate"
          />
          <p className="text-[11px] text-slate-400 px-2.5 truncate">
            {hasUnsavedChanges ? 'Unsaved edits' : resume?.id ? 'Saved to account' : 'Draft mode'} &bull;{' '}
            {currentTpl.name}
          </p>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onOpenTemplates}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <LayoutTemplate className="w-3.5 h-3.5 text-blue-600" />
          <span className="hidden sm:inline">Template:</span> {currentTpl.name}
        </button>

        <button
          type="button"
          onClick={onOpenAiTab}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="hidden md:inline">AI Coach</span>
        </button>

        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-60 transition-colors"
        >
          {saving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : hasUnsavedChanges ? (
            <Save className="w-3.5 h-3.5" />
          ) : (
            <Check className="w-3.5 h-3.5 text-emerald-400" />
          )}
          {saving ? 'Saving...' : isAuthenticated ? 'Save' : 'Save (Login)'}
        </button>

        <button
          type="button"
          onClick={onPrint}
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <Printer className="w-3.5 h-3.5" />
          Print Resume
        </button>

        <button
          type="button"
          onClick={onCheckQuality}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition-colors"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          Check Resume Quality
        </button>

        <button
          type="button"
          onClick={onDownloadPdf}
          disabled={exporting}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 shadow-sm transition-colors"
        >
          {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
          {exporting ? 'Exporting...' : 'Download PDF'}
        </button>
      </div>
    </header>
  );
}
