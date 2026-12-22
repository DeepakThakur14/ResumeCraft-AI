import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, FileText, Sparkles, ArrowRight, Search } from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import Modal from '../components/common/Modal';
import StatsCards from '../components/dashboard/StatsCards';
import ResumeCard from '../components/dashboard/ResumeCard';
import TemplateGalleryModal from '../components/dashboard/TemplateGalleryModal';
import TemplatePreviewThumbnail from '../components/preview/TemplatePreviewThumbnail';
import QualityReportModal from '../components/editor/QualityReportModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/common/Toast';
import { resumeService } from '../services/resumeService';
import { aiService } from '../services/aiService';
import { exportResumeToPdf } from '../services/pdfExportService';
import { RESUME_TEMPLATES } from '../constants/templates';
import {
  evaluateResumeQuality,
  applyIgnoredToReport,
  runAuthoritativeQualityValidation,
} from '../utils/resumeQualityGate';

export default function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [qualityTarget, setQualityTarget] = useState(null);
  const [qualityReport, setQualityReport] = useState(null);
  const [ignoredIssues, setIgnoredIssues] = useState([]);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfVerification, setPdfVerification] = useState(null);
  const [pdfError, setPdfError] = useState('');

  const fetchResumes = useCallback(async () => {
    setLoading(true);
    try {
      const list = await resumeService.listResumes();
      setResumes(list || []);
    } catch (err) {
      showToast(err.message || 'Failed to load resumes', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchResumes();
  }, [fetchResumes]);

  const recentlyEdited = useMemo(() => {
    return [...resumes]
      .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0))
      .slice(0, 3);
  }, [resumes]);

  const filteredResumes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return resumes;
    return resumes.filter(
      (r) =>
        r.title?.toLowerCase().includes(q) ||
        r.personalInfo?.fullName?.toLowerCase().includes(q) ||
        r.templateSlug?.toLowerCase().includes(q)
    );
  }, [resumes, search]);

  const handleSelectNewTemplate = (slug) => {
    setTemplateModalOpen(false);
    navigate(`/editor/new?template=${slug}`);
  };

  const handleDuplicate = async (id) => {
    try {
      const copy = await resumeService.duplicateResume(id);
      setResumes((prev) => [copy, ...prev]);
      showToast('Resume duplicated successfully!');
    } catch (err) {
      showToast(err.message || 'Failed to duplicate resume', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await resumeService.deleteResume(deleteTarget.id);
      setResumes((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      showToast(`Deleted "${deleteTarget.title}"`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err.message || 'Failed to delete resume', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleDownloadPdf = async (resume) => {
    try {
      const fullResume = resume.experience ? resume : await resumeService.getResume(resume.id);
      setQualityTarget(fullResume);
      setIgnoredIssues([]);
      setPdfVerification(null);
      setPdfError('');
      setQualityReport(evaluateResumeQuality(fullResume, null, []));
      const authRes = await runAuthoritativeQualityValidation(fullResume, null, []);
      setQualityReport(authRes.qualityReport);
    } catch (err) {
      showToast(err.message || 'Could not analyze resume for export', 'error');
    }
  };

  const handleDashboardProceedDownload = async () => {
    if (!qualityTarget) return;
    setExportingPdf(true);
    setPdfError('');
    setPdfVerification(null);
    try {
      const res = await exportResumeToPdf(qualityTarget);
      setPdfVerification(res.verification || null);
      if (res.verification && !res.verification.verified) {
        const msg = res.verification.errors?.[0] || 'PDF verification failed.';
        setPdfError(msg);
        showToast(msg, 'error');
        return;
      }
      showToast(`Verified & Downloaded ${res.filename}`);
    } catch (err) {
      if (err.verification) setPdfVerification(err.verification);
      const msg = err.message || 'PDF export failed';
      setPdfError(msg);
      showToast(msg, 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleDashboardAiFix = async (issue) => {
    if (!qualityTarget || !issue.fixAction) return;
    const action = issue.fixAction;
    let next = qualityTarget;
    if (action.type === 'dedupe-skills') {
      const seen = new Set();
      const nextSkills = {};
      for (const [cat, list] of Object.entries(qualityTarget.skills || {})) {
        nextSkills[cat] = (Array.isArray(list) ? list : []).filter((s) => {
          const k = String(s).trim().toLowerCase();
          if (!k || seen.has(k)) return false;
          seen.add(k);
          return true;
        });
      }
      next = { ...qualityTarget, skills: nextSkills };
    } else if (action.type === 'improve-project') {
      const proj = qualityTarget.projects?.[action.index];
      if (proj) {
        const res = await aiService.improveProject(proj, qualityTarget.personalInfo?.professionalTitle || '');
        next = {
          ...qualityTarget,
          projects: qualityTarget.projects.map((p, idx) =>
            idx === action.index ? { ...p, projectDescription: res.improvedDescription } : p
          ),
        };
      }
    }
    const saved = await resumeService.updateResume(next.id, next);
    setQualityTarget(saved);
    setResumes((prev) => prev.map((r) => (r.id === saved.id ? saved : r)));
    setQualityReport(evaluateResumeQuality(saved, null, ignoredIssues));
    showToast('Applied fix and saved resume.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200/90 p-6 shadow-soft">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              Personal Resume Workspace
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Welcome back, {user?.fullName || 'Creator'}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Manage your saved resumes, duplicate role-specific versions, or start fresh with an ATS-ready template.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTemplateModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            Create New Resume
          </button>
        </div>

        {/* Statistics */}
        <StatsCards resumes={resumes} />

        {/* Recently Edited */}
        {recentlyEdited.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Recently Edited Resumes</h2>
              <span className="text-xs font-medium text-slate-500">Quick resume access</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {recentlyEdited.map((resume) => (
                <ResumeCard
                  key={`recent-${resume.id}`}
                  resume={resume}
                  onDuplicate={handleDuplicate}
                  onDelete={setDeleteTarget}
                  onDownloadPdf={handleDownloadPdf}
                />
              ))}
            </div>
          </section>
        )}

        {/* My Resumes */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">My Resumes ({resumes.length})</h2>
              <p className="text-xs text-slate-500">All resumes are privately saved to your account</p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search saved resumes..."
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-44 rounded-2xl bg-white border border-slate-200 animate-pulse p-5" />
              ))}
            </div>
          ) : filteredResumes.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                {search ? 'No matching resumes found' : 'You have not created a resume yet'}
              </h3>
              <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                {search
                  ? 'Try another keyword or clear your search filter.'
                  : 'Select any of our Indian & ATS-ready templates below to start building a clean resume.'}
              </p>
              {!search && (
                <button
                  type="button"
                  onClick={() => setTemplateModalOpen(true)}
                  className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700"
                >
                  <Plus className="w-4 h-4" />
                  Create Your First Resume
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredResumes.map((resume) => (
                <ResumeCard
                  key={resume.id}
                  resume={resume}
                  onDuplicate={handleDuplicate}
                  onDelete={setDeleteTarget}
                  onDownloadPdf={handleDownloadPdf}
                />
              ))}
            </div>
          )}
        </section>

        {/* Available Templates */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Available Templates</h2>
              <p className="text-xs text-slate-500">Start blank or load realistic sample content to customize</p>
            </div>
            <button
              type="button"
              onClick={() => setTemplateModalOpen(true)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Browse all 10 templates
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {RESUME_TEMPLATES.slice(0, 5).map((tpl) => (
              <div
                key={tpl.slug}
                className="bg-white rounded-2xl border border-slate-200 p-3 shadow-soft hover:shadow-card transition-all flex flex-col"
              >
                <TemplatePreviewThumbnail resume={tpl.sampleData} maxHeightClass="h-44" />
                <h3 className="mt-3 font-bold text-xs text-slate-900 truncate">{tpl.name}</h3>
                <p className="text-[11px] text-slate-500 truncate">{tpl.category}</p>
                <button
                  type="button"
                  onClick={() => handleSelectNewTemplate(tpl.slug, false)}
                  className="mt-3 w-full py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-blue-600 transition-colors"
                >
                  Use Template
                </button>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Template Picker Modal */}
      <TemplateGalleryModal
        isOpen={templateModalOpen}
        onClose={() => setTemplateModalOpen(false)}
        onSelectTemplate={handleSelectNewTemplate}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Resume"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Are you sure you want to permanently delete{' '}
            <strong className="text-slate-900">&ldquo;{deleteTarget?.title}&rdquo;</strong>? This action cannot be undone.
          </p>
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 rounded-xl text-sm font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={deleting}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {deleting ? 'Deleting...' : 'Delete Resume'}
            </button>
          </div>
        </div>
      </Modal>

      <QualityReportModal
        isOpen={Boolean(qualityTarget)}
        onClose={() => setQualityTarget(null)}
        report={qualityReport}
        onRecheck={() => {
          if (qualityTarget) {
            setQualityReport(evaluateResumeQuality(qualityTarget, null, ignoredIssues));
          }
        }}
        onEditManually={() => {
          if (qualityTarget?.id) {
            navigate(`/editor/${qualityTarget.id}`);
          }
        }}
        onFixWithAi={handleDashboardAiFix}
        onIgnoreIssue={(id) => {
          const next = [...new Set([...ignoredIssues, id])];
          setIgnoredIssues(next);
          setQualityReport((prev) => applyIgnoredToReport(prev, next));
        }}
        onUnignoreIssue={(id) => {
          const next = ignoredIssues.filter((x) => x !== id);
          setIgnoredIssues(next);
          setQualityReport((prev) => applyIgnoredToReport(prev, next));
        }}
        onProceedDownload={handleDashboardProceedDownload}
        exporting={exportingPdf}
        pdfVerification={pdfVerification}
        pdfError={pdfError}
      />

      <Footer />
    </div>
  );
}
