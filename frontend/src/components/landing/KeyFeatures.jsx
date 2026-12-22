import {
  Sliders,
  Sparkles,
  FileDown,
  Repeat,
  Eye,
  ShieldCheck,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Eye,
    title: 'Split-Screen Real-Time Preview',
    description:
      'Every keystroke updates your A4 resume live with accurate page breaks, margins, zoom controls, and multi-page navigation.',
  },
  {
    icon: Repeat,
    title: 'Lossless Template Switching',
    description:
      'Switch between Single-Column ATS, Two-Column Modern, Executive, or Developer layouts instantaneously without re-entering data.',
  },
  {
    icon: Sparkles,
    title: 'Honest AI Resume Assistant',
    description:
      'Generate summaries from your actual profile, strengthen project bullets, fix grammar, check ATS keywords, and calculate a quality score.',
  },
  {
    icon: Sliders,
    title: 'Granular Design Controls',
    description:
      'Fine-tune font family, text size, accent palette, section spacing, line height, margins, section order, and section visibility.',
  },
  {
    icon: FileDown,
    title: 'A4 Vector PDF & Print Export',
    description:
      'Export crisp A4 PDFs with selectable text, clickable email/LinkedIn/GitHub/portfolio links, and clean multi-page pagination.',
  },
  {
    icon: ShieldCheck,
    title: 'Private Cloud Storage',
    description:
      'Your saved resumes are stored securely per account in MySQL so you can duplicate, refine, and tailor versions per job role.',
  },
];

export default function KeyFeatures() {
  return (
    <section id="features" className="py-20 bg-slate-50/70 border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-600">Key Features</span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Everything you need to craft a standout application
          </h2>
          <p className="mt-3 text-slate-600">
            Built with clean engineering and modern SaaS UX so creating tailored resumes feels effortless.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-soft"
              >
                <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">{feat.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{feat.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
