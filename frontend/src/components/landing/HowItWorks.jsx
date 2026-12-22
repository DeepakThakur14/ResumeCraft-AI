import { LayoutTemplate, PenTool, Sparkles, Download } from 'lucide-react';

const STEPS = [
  {
    step: '01',
    icon: LayoutTemplate,
    title: 'Choose a Pro Template',
    description:
      'Pick from 10 carefully engineered A4 layouts across ATS Classic, Software Developer, Data Scientist, Executive, and Two-Column designs.',
  },
  {
    step: '02',
    icon: PenTool,
    title: 'Enter Your Details Live',
    description:
      'Fill in structured sections for experience, projects, skills, education, and achievements while watching your resume update instantly.',
  },
  {
    step: '03',
    icon: Sparkles,
    title: 'Refine with AI & Styling',
    description:
      'Generate crisp summaries, strengthen project bullets with action verbs, check ATS keyword coverage, and customize fonts and margins.',
  },
  {
    step: '04',
    icon: Download,
    title: 'Export Print-Ready PDF',
    description:
      'Download clean multi-page A4 PDFs with clickable portfolio, GitHub, email, and LinkedIn links matching your preview accurately.',
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 bg-slate-50/70 border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-600">How It Works</span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            From blank page to interview-ready in four steps
          </h2>
          <p className="mt-3 text-slate-600">
            No manual spacing headaches, broken margins, or formatting guesswork. Focus on your story while ResumeCraft handles the design.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-soft hover:shadow-card transition-shadow"
              >
                <div className="flex items-center justify-between mb-5">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-slate-300 tracking-widest">{item.step}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
