import { Link } from 'react-router-dom';
import { Shield, Check, Sparkles, ArrowRight } from 'lucide-react';

const HIGHLIGHTS = [
  'Strict ATS-readable headings and clean logical reading order',
  'Never invents fake skills, degrees, or fabricated work history',
  'True A4 pagination preventing cut-off lines across multi-page PDFs',
  '10 genuinely distinct layouts — switch anytime without retyping',
  'Privacy-first storage with encrypted passwords and isolated user workspaces',
  'Built-in intelligent assistant works even without external AI keys',
];

export default function WhyChooseUs() {
  return (
    <section id="about" className="py-20 bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
              Why Choose ResumeCraft AI
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Engineered for accuracy, design discipline, and career credibility
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Most online builders lock you into bloated templates, clip text across page boundaries, or charge hidden fees just to download a clean PDF. ResumeCraft AI puts engineering rigor first — clean typography, authentic AI guidance, and reliable multi-page exports.
            </p>
            <ul className="space-y-3 pt-2">
              {HIGHLIGHTS.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-slate-700">
                  <span className="w-5 h-5 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="pt-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors"
              >
                Start Building Free
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 p-6 bg-slate-50/70">
              <p className="text-3xl font-extrabold text-slate-900">10</p>
              <p className="text-sm font-semibold text-slate-800 mt-1">Purpose-Built Templates</p>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                From ATS Classic to Two-Column Modern, Software Developer, Data Scientist, and Academic CV.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 p-6 bg-slate-50/70">
              <p className="text-3xl font-extrabold text-blue-600">A4</p>
              <p className="text-sm font-semibold text-slate-800 mt-1">Exact Print Geometry</p>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                210mm &times; 297mm sheet pagination ensures your live preview matches the downloaded PDF.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 p-6 bg-slate-50/70">
              <div className="flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-indigo-600" />
                <p className="text-xl font-bold text-slate-900">Honest AI</p>
              </div>
              <p className="text-sm font-semibold text-slate-800 mt-2">Zero Fabrication Guarantee</p>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Improves clarity, action verbs, and grammar solely using your real background and projects.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 p-6 bg-slate-50/70">
              <div className="flex items-center gap-2">
                <Shield className="w-6 h-6 text-emerald-600" />
                <p className="text-xl font-bold text-slate-900">Secure</p>
              </div>
              <p className="text-sm font-semibold text-slate-800 mt-2">Protected User Workspace</p>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                JWT sessions, bcrypt password hashing, and parameterized MySQL queries keep your data private.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
