import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Copy, Trash2, Download, Calendar, LayoutTemplate } from 'lucide-react';
import { getTemplateBySlug } from '../../constants/templates';
import { calculateResumeCompleteness } from '../../utils/resumeHelpers';

export default function ResumeCard({ resume, onDuplicate, onDelete, onDownloadPdf }) {
  const [downloading, setDownloading] = useState(false);
  const [duplicating, setDuplicating] = useState(false);

  const template = getTemplateBySlug(resume.templateSlug);
  const completeness = calculateResumeCompleteness(resume);
  const formattedDate = resume.updatedAt
    ? new Date(resume.updatedAt).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'Just now';

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await onDownloadPdf(resume);
    } finally {
      setDownloading(false);
    }
  };

  const handleDuplicate = async () => {
    setDuplicating(true);
    try {
      await onDuplicate(resume.id);
    } finally {
      setDuplicating(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-soft hover:shadow-card transition-all flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-bold text-slate-900 truncate" title={resume.title}>
              {resume.title || 'Untitled Resume'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {resume.personalInfo?.fullName || 'No name added yet'}
              {resume.personalInfo?.professionalTitle ? ` • ${resume.personalInfo.professionalTitle}` : ''}
            </p>
          </div>
          <span
            className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
              completeness >= 80
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : completeness >= 50
                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}
          >
            {completeness}% ready
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 font-medium text-slate-700">
            <LayoutTemplate className="w-3.5 h-3.5 text-blue-600" />
            {template.name}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            {formattedDate}
          </span>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2">
        <Link
          to={`/editor/${resume.id}`}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors"
        >
          <Edit3 className="w-3.5 h-3.5" />
          Edit
        </Link>
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-colors"
          title="Download PDF"
        >
          <Download className="w-3.5 h-3.5 text-emerald-600" />
          {downloading ? 'Exporting...' : 'PDF'}
        </button>
        <button
          type="button"
          onClick={handleDuplicate}
          disabled={duplicating}
          className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 disabled:opacity-50 transition-colors"
          title="Duplicate resume"
          aria-label="Duplicate resume"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(resume)}
          className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition-colors"
          title="Delete resume"
          aria-label="Delete resume"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
