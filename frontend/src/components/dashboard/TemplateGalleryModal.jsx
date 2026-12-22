import { Check } from 'lucide-react';
import Modal from '../common/Modal';
import { RESUME_TEMPLATES } from '../../constants/templates';
import TemplatePreviewThumbnail from '../preview/TemplatePreviewThumbnail';

export default function TemplateGalleryModal({
  isOpen,
  onClose,
  onSelectTemplate,
  currentTemplateSlug = null,
  title = 'Choose a Resume Template',
  subtitle = 'Pick any layout — your entered content automatically adapts without losing data.',
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} subtitle={subtitle} maxWidth="max-w-5xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {RESUME_TEMPLATES.map((tpl) => {
          const isCurrent = tpl.slug === currentTemplateSlug;
          return (
            <div
              key={tpl.slug}
              className={`rounded-2xl border p-3.5 transition-all flex flex-col ${
                isCurrent
                  ? 'border-blue-600 ring-2 ring-blue-100 bg-blue-50/20'
                  : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-soft'
              }`}
            >
              <TemplatePreviewThumbnail resume={tpl.sampleData} maxHeightClass="h-56" />
              <div className="mt-3 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-sm text-slate-900">{tpl.name}</h4>
                    {isCurrent && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                        <Check className="w-3 h-3" />
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{tpl.tagline}</p>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectTemplate(tpl.slug, false)}
                    className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                  >
                    {currentTemplateSlug ? 'Switch Layout' : 'Start Blank Resume'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
