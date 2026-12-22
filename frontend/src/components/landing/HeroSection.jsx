import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Sparkles, Layers } from 'lucide-react';
import TemplatePreviewThumbnail from '../preview/TemplatePreviewThumbnail';
import { RESUME_TEMPLATES } from '../../constants/templates';

export default function HeroSection() {
  const featuredResume = RESUME_TEMPLATES[0].sampleData;

  return (
    <section className="relative overflow-hidden bg-white pt-12 pb-20 lg:pt-20 lg:pb-28 border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200/70 text-blue-700 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              AI-Assisted ATS Resume Builder &bull; 10 Pro A4 Templates
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
              Build a Professional Resume That Gets You Noticed
            </h1>

            <p className="text-lg text-slate-600 leading-relaxed max-w-xl">
              Create ATS-friendly resumes in minutes using professionally designed templates. Customize typography, optimize bullets with AI, switch templates without losing data, and download crisp A4 PDFs.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/editor/new"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-card transition-all"
              >
                Create My Resume
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/templates"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all"
              >
                <Layers className="w-4 h-4 text-blue-600" />
                Explore Templates
              </Link>
            </div>

            <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-medium text-slate-600">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Real-time A4 Live Preview</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Instant Template Switching</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Clickable Links & PDF Export</span>
              </div>
            </div>
          </div>

          {/* Right Live Preview Card */}
          <div className="lg:col-span-6">
            <div className="relative mx-auto max-w-md lg:max-w-lg rounded-2xl bg-slate-50 p-4 sm:p-6 border border-slate-200 shadow-card">
              <div className="flex items-center justify-between mb-3 px-1">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                </div>
                <span className="text-xs font-medium text-slate-500">Live A4 Preview &bull; Modern Professional</span>
              </div>
              <TemplatePreviewThumbnail resume={featuredResume} maxHeightClass="h-[430px]" />
              <div className="mt-4 flex items-center justify-between bg-white rounded-xl border border-slate-200 px-4 py-2.5">
                <div>
                  <p className="text-xs font-semibold text-slate-900">ATS Compatibility Check</p>
                  <p className="text-[11px] text-slate-500">Structured headings &bull; Selectable PDF text</p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  96 / 100
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
