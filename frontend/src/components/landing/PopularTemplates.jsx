import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { RESUME_TEMPLATES } from '../../constants/templates';
import TemplatePreviewThumbnail from '../preview/TemplatePreviewThumbnail';

export default function PopularTemplates() {
  const showcased = RESUME_TEMPLATES.slice(0, 6);

  return (
    <section className="py-20 bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
              Popular Resume Templates
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              {RESUME_TEMPLATES.length} Distinct Layouts Built for Indian &amp; Global Hiring Pipelines
            </h2>
            <p className="mt-2 text-slate-600 max-w-2xl">
              Every template has its own typography, hierarchy, and A4 grid — and you can switch templates anytime without losing a single word.
            </p>
          </div>
          <Link
            to="/templates"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 shrink-0"
          >
            View all {RESUME_TEMPLATES.length} templates
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {showcased.map((tpl) => (
            <div
              key={tpl.slug}
              className="group bg-white rounded-2xl border border-slate-200 p-4 shadow-soft hover:shadow-card transition-all flex flex-col"
            >
              <TemplatePreviewThumbnail resume={tpl.sampleData} maxHeightClass="h-72" />
              <div className="mt-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-slate-900">{tpl.name}</h3>
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {tpl.badge}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{tpl.tagline}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-400">{tpl.category}</span>
                  <Link
                    to={`/editor/new?template=${tpl.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    Use Template
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
