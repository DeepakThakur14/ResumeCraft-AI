import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Eye, ArrowRight, Search } from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import Modal from '../components/common/Modal';
import TemplatePreviewThumbnail from '../components/preview/TemplatePreviewThumbnail';
import A4PageRenderer from '../components/preview/A4PageRenderer';
import { RESUME_TEMPLATES } from '../constants/templates';

export default function TemplatesPage() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [previewTemplate, setPreviewTemplate] = useState(null);

  const categories = useMemo(
    () => ['All', ...new Set(RESUME_TEMPLATES.map((t) => t.category))],
    []
  );

  const filteredTemplates = useMemo(() => {
    return RESUME_TEMPLATES.filter((t) => {
      const catMatch = selectedCategory === 'All' || t.category === selectedCategory;
      const q = search.trim().toLowerCase();
      const textMatch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [selectedCategory, search]);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar />

      <main className="flex-1 py-12 bg-slate-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
              Template Gallery
            </span>
            <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Choose Your Professional Resume Template
            </h1>
            <p className="mt-3 text-slate-600">
              All {RESUME_TEMPLATES.length} ATS-ready Indian &amp; global layouts feature clean A4 typography and instant template switching without losing data. New resumes start blank; click &ldquo;Load Sample Resume&rdquo; inside the editor anytime.
            </p>
          </div>

          {/* Filters */}
          <div className="mt-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                    selectedCategory === cat
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search templates..."
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Grid */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredTemplates.map((tpl) => (
              <div
                key={tpl.slug}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-soft hover:shadow-card transition-all flex flex-col"
              >
                <div className="relative group">
                  <TemplatePreviewThumbnail resume={tpl.sampleData} maxHeightClass="h-80" />
                  <button
                    type="button"
                    onClick={() => setPreviewTemplate(tpl)}
                    className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900/90 text-white hover:bg-slate-900 shadow-sm transition-opacity"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview Sample
                  </button>
                </div>

                <div className="mt-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-bold text-slate-900">{tpl.name}</h2>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
                        {tpl.badge}
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-slate-400 mt-0.5">{tpl.layout}</p>
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed">{tpl.description}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                    <Link
                      to={`/editor/new?template=${tpl.slug}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                    >
                      Start Blank Resume
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      <Modal
        isOpen={Boolean(previewTemplate)}
        onClose={() => setPreviewTemplate(null)}
        title={previewTemplate ? `${previewTemplate.name} — Live A4 Sample` : ''}
        subtitle={previewTemplate?.layout}
        maxWidth="max-w-5xl"
      >
        {previewTemplate && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <p className="text-xs text-slate-600">{previewTemplate.description}</p>
              <div className="flex items-center gap-2">
                <Link
                  to={`/editor/new?template=${previewTemplate.slug}`}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
                >
                  Start Blank Resume
                </Link>
              </div>
            </div>
            <div className="bg-slate-100 rounded-xl p-6 overflow-auto flex justify-center">
              <div style={{ width: '794px' }}>
                <A4PageRenderer resume={previewTemplate.sampleData} />
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Footer />
    </div>
  );
}
