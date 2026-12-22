import { Quote } from 'lucide-react';

const TESTIMONIALS = [
  {
    name: 'Ritika Verma',
    role: 'Software Engineer @ Razorpay',
    quote:
      'Switching between the Software Developer and ATS Classic templates without losing my project bullets saved me hours when tailoring applications.',
  },
  {
    name: 'Siddharth Joshi',
    role: 'Data Scientist @ Swiggy',
    quote:
      'The ATS keyword check and Resume Score immediately showed missing ML deployment terms from my summary. Cleanest A4 PDF export I have used.',
  },
  {
    name: 'Neha Kulkarni',
    role: 'Final-Year CS Graduate, NIT',
    quote:
      'The Fresher template put my CGPA, internships, and GitHub projects cleanly on one crisp A4 page with clickable links that worked for campus placements.',
  },
];

export default function Testimonials() {
  return (
    <section className="py-20 bg-slate-50/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-600">Testimonials</span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Trusted by engineers, graduates, and leaders
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t) => (
            <div
              key={t.name}
              className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-soft flex flex-col justify-between"
            >
              <div>
                <Quote className="w-7 h-7 text-blue-100 fill-blue-50 mb-3" />
                <p className="text-sm text-slate-700 leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100">
                <p className="text-sm font-bold text-slate-900">{t.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
