import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { FileEdit, Palette, Sparkles, Eye, Wand2 } from 'lucide-react';
import EditorToolbar from '../components/editor/EditorToolbar';
import SectionTabs from '../components/editor/SectionTabs';
import PersonalInfoForm from '../components/editor/forms/PersonalInfoForm';
import SummaryForm from '../components/editor/forms/SummaryForm';
import SkillsForm from '../components/editor/forms/SkillsForm';
import EducationForm from '../components/editor/forms/EducationForm';
import ExperienceForm from '../components/editor/forms/ExperienceForm';
import MultiEntrySection from '../components/editor/forms/MultiEntrySection';
import CustomSectionEditor from '../components/editor/forms/CustomSectionEditor';
import { SECTION_CONFIGS } from '../components/editor/forms/sectionConfigs';
import DesignPanel from '../components/editor/DesignPanel';
import AIAssistantPanel from '../components/editor/AIAssistantPanel';
import LivePreviewPane from '../components/preview/LivePreviewPane';
import PrintResumePortal from '../components/preview/PrintResumePortal';
import TemplateGalleryModal from '../components/dashboard/TemplateGalleryModal';
import QualityReportModal from '../components/editor/QualityReportModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/common/Toast';
import { resumeService } from '../services/resumeService';
import { aiService } from '../services/aiService';
import { exportResumeToPdf, exportResumeToDocx, printResume } from '../services/pdfExportService';
import { getTemplateBySlug } from '../constants/templates';
import { createEmptyResume } from '../constants/defaultResume';
import { normalizeResumeData } from '../utils/resumeHelpers';
import {
  evaluateResumeQuality,
  applyIgnoredToReport,
  runAuthoritativeQualityValidation,
} from '../utils/resumeQualityGate';

const DRAFT_STORAGE_KEY = 'resumecraft_unsaved_draft';

export default function EditorPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const isNew = !id || id === 'new';

  const [resume, setResume] = useState(() => createEmptyResume());
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [editorMode, setEditorMode] = useState('content'); // 'content' | 'design' | 'ai'
  const [activeSection, setActiveSection] = useState('personal');
  const [mobileView, setMobileView] = useState('edit'); // 'edit' | 'preview'
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [qualityModalOpen, setQualityModalOpen] = useState(false);
  const [qualityReport, setQualityReport] = useState(null);
  const [jobMatchResult, setJobMatchResult] = useState(null);
  const [recheckingQuality, setRecheckingQuality] = useState(false);
  const [ignoredIssues, setIgnoredIssues] = useState([]);
  const [pdfVerification, setPdfVerification] = useState(null);
  const [pdfError, setPdfError] = useState('');
  const [exportingDocx, setExportingDocx] = useState(false);
  const [docxVerification, setDocxVerification] = useState(null);
  const initializedRouteRef = useRef('');

  useEffect(() => {
    const routeKey = `${id || 'new'}:${isAuthenticated ? 'auth' : 'guest'}`;
    if (initializedRouteRef.current === routeKey) {
      return;
    }

    let active = true;
    const init = async () => {
      if (isNew) {
        initializedRouteRef.current = routeKey;
        const tplSlug = searchParams.get('template') || 'modern-professional';
        const tpl = getTemplateBySlug(tplSlug);

        // Restore local draft if returning right after login/signup
        const draftRaw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
        if (draftRaw && !searchParams.get('template')) {
          try {
            const parsed = JSON.parse(draftRaw);
            if (active) {
              setResume(normalizeResumeData(parsed));
              setHasUnsavedChanges(true);
              setLoading(false);
              return;
            }
          } catch {
            // ignore corrupted draft
          }
        }

        const initial = normalizeResumeData({
          ...createEmptyResume(tpl.slug, `${tpl.name} Resume`),
          settings: { ...tpl.defaultDesign },
        });

        if (active) {
          setResume(initial);
          setLoading(false);
        }
        return;
      }

      if (!isAuthenticated) {
        navigate('/login', { replace: true });
        return;
      }

      initializedRouteRef.current = routeKey;
      setLoading(true);
      try {
        const fetched = await resumeService.getResume(id);
        if (active) {
          setResume(normalizeResumeData(fetched));
          setHasUnsavedChanges(false);
        }
      } catch (err) {
        showToast(err.message || 'Could not load resume', 'error');
        navigate('/dashboard', { replace: true });
      } finally {
        if (active) setLoading(false);
      }
    };

    init();
    return () => {
      active = false;
    };
  }, [id, isNew, isAuthenticated, navigate, searchParams, showToast]);

  const updateResumeState = useCallback((updater) => {
    setResume((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (!next.id) {
        try {
          sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
      }
      return next;
    });
    setHasUnsavedChanges(true);
  }, []);

  const handleSave = async () => {
    if (!isAuthenticated) {
      try {
        sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(resume));
      } catch {
        // ignore
      }
      showToast('Please sign in or register to save your resume to your account.', 'info');
      navigate('/login', { state: { from: { pathname: '/editor/new' } } });
      return;
    }

    if (!resume.personalInfo?.fullName?.trim()) {
      showToast('Please enter your Full Name under Personal Information before saving.', 'error');
      setEditorMode('content');
      setActiveSection('personal');
      return;
    }

    setSaving(true);
    try {
      let saved;
      if (resume.id) {
        saved = await resumeService.updateResume(resume.id, resume);
      } else {
        saved = await resumeService.createResume(resume);
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
        navigate(`/editor/${saved.id}`, { replace: true });
      }
      setResume(normalizeResumeData(saved));
      setHasUnsavedChanges(false);
      showToast('Resume saved successfully!');
    } catch (err) {
      showToast(err.message || 'Failed to save resume', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTemplateSwitch = (newSlug) => {
    const tpl = getTemplateBySlug(newSlug);
    updateResumeState((prev) => ({
      ...prev,
      templateSlug: tpl.slug,
      settings: {
        ...prev.settings,
        primaryColor: tpl.defaultDesign.primaryColor,
        headingColor: tpl.defaultDesign.headingColor,
        textColor: tpl.defaultDesign.textColor,
      },
    }));
    if (isNew) {
      setSearchParams({ template: tpl.slug });
    }
    setTemplateModalOpen(false);
    showToast(`Switched to ${tpl.name} template — all data preserved!`);
  };

  const handleResetDesign = () => {
    const tpl = getTemplateBySlug(resume.templateSlug);
    updateResumeState((prev) => ({
      ...prev,
      settings: {
        ...tpl.defaultDesign,
      },
    }));
    showToast('Design settings reset to template defaults.');
  };

  const handleLoadSampleData = () => {
    const tpl = getTemplateBySlug(resume.templateSlug);
    updateResumeState((prev) =>
      normalizeResumeData({
        ...tpl.sampleData,
        id: prev.id,
        title: prev.title || tpl.sampleData.title,
        templateSlug: prev.templateSlug,
      })
    );
    showToast(`Loaded sample content for ${tpl.name}!`);
  };

  const handleToggleHiddenSection = (sectionKey) => {
    updateResumeState((prev) => {
      const hidden = prev.settings?.hiddenSections || [];
      const nextHidden = hidden.includes(sectionKey)
        ? hidden.filter((k) => k !== sectionKey)
        : [...hidden, sectionKey];
      return {
        ...prev,
        settings: { ...prev.settings, hiddenSections: nextHidden },
      };
    });
  };

  const handleAddOptionalSection = (key) => {
    if (key === 'custom') {
      const customId = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const count = (resume.customSections || []).length + 1;
      const newCustom = {
        id: customId,
        title: `Custom Section ${count}`,
        entries: [],
      };
      updateResumeState((prev) => ({
        ...prev,
        customSections: [...(prev.customSections || []), newCustom],
        settings: {
          ...prev.settings,
          sectionOrder: [...(prev.settings?.sectionOrder || []), customId],
        },
      }));
      setActiveSection(customId);
      showToast('Added Custom Section.');
      return;
    }

    updateResumeState((prev) => {
      const existingActive = prev.settings?.activeOptionalSections || [];
      const nextActive = existingActive.includes(key) ? existingActive : [...existingActive, key];
      const nextHidden = (prev.settings?.hiddenSections || []).filter((k) => k !== key);
      const existingOrder = prev.settings?.sectionOrder || [];
      const nextOrder = existingOrder.includes(key) ? existingOrder : [...existingOrder, key];
      return {
        ...prev,
        settings: {
          ...prev.settings,
          activeOptionalSections: nextActive,
          hiddenSections: nextHidden,
          sectionOrder: nextOrder,
        },
      };
    });
    setActiveSection(key);
  };

  const handleRemoveOptionalSection = (key, isCustom = false) => {
    updateResumeState((prev) => {
      if (isCustom) {
        return {
          ...prev,
          customSections: (prev.customSections || []).filter((cs) => cs.id !== key),
          settings: {
            ...prev.settings,
            sectionOrder: (prev.settings?.sectionOrder || []).filter((k) => k !== key),
            hiddenSections: (prev.settings?.hiddenSections || []).filter((k) => k !== key),
          },
        };
      }
      return {
        ...prev,
        [key]: [],
        settings: {
          ...prev.settings,
          activeOptionalSections: (prev.settings?.activeOptionalSections || []).filter((k) => k !== key),
          hiddenSections: (prev.settings?.hiddenSections || []).filter((k) => k !== key),
        },
      };
    });
    if (activeSection === key) {
      setActiveSection('personal');
    }
    showToast('Removed optional section.');
  };

  const handleSectionSavedToast = (sectionTitle) => {
    showToast(`${sectionTitle} updated in preview.`);
  };

  const runQualityEvaluation = useCallback(
    async (targetResume = resume, nextIgnored = ignoredIssues, jobDescription = '') => {
      const rootEl = document.getElementById('resume-print-root');
      const localFast = evaluateResumeQuality(targetResume, rootEl, nextIgnored);
      setQualityReport(localFast);

      setRecheckingQuality(true);
      try {
        const res = await runAuthoritativeQualityValidation(
          targetResume,
          rootEl,
          nextIgnored,
          jobDescription,
          targetResume.personalInfo?.professionalTitle || ''
        );
        setQualityReport(res.qualityReport);
        setJobMatchResult(res.jobMatch);
        return res.qualityReport;
      } finally {
        setRecheckingQuality(false);
      }
    },
    [resume, ignoredIssues]
  );

  const handleOpenQualityGate = () => {
    setPdfVerification(null);
    setPdfError('');
    setDocxVerification(null);
    setQualityModalOpen(true);
    runQualityEvaluation(resume, ignoredIssues);
  };

  const handleRecheckQuality = async (jobDescription = '') => {
    setPdfVerification(null);
    setPdfError('');
    setDocxVerification(null);
    await runQualityEvaluation(resume, ignoredIssues, jobDescription);
    showToast('Resume quality & verification checks refreshed.');
  };

  const handleIgnoreIssue = (issueId) => {
    const nextIgnored = [...new Set([...ignoredIssues, issueId])];
    setIgnoredIssues(nextIgnored);
    setQualityReport((prev) => applyIgnoredToReport(prev, nextIgnored));
  };

  const handleUnignoreIssue = (issueId) => {
    const nextIgnored = ignoredIssues.filter((id) => id !== issueId);
    setIgnoredIssues(nextIgnored);
    setQualityReport((prev) => applyIgnoredToReport(prev, nextIgnored));
  };

  const handleConfirmLocation = (loc) => {
    const nextResume = {
      ...resume,
      personalInfo: {
        ...resume.personalInfo,
        location: loc.normalizedLocation,
        locationVerified: true,
        locationMetadata: {
          city: loc.city,
          state: loc.state,
          country: loc.country,
          provider: loc.provider,
        },
      },
    };
    updateResumeState(nextResume);
    showToast(`Confirmed location: ${loc.normalizedLocation}`);
    setTimeout(() => runQualityEvaluation(nextResume, ignoredIssues), 100);
  };

  const handleConfirmAddSkill = (skillName) => {
    const existing = resume.skills?.tools || [];
    if (existing.some((s) => s.toLowerCase() === skillName.toLowerCase())) return;
    const nextResume = {
      ...resume,
      skills: {
        ...resume.skills,
        tools: [...existing, skillName],
      },
    };
    updateResumeState(nextResume);
    showToast(`Confirmed and added "${skillName}" to Tools.`);
    setTimeout(() => runQualityEvaluation(nextResume, ignoredIssues), 100);
  };

  const handleEditManuallyFromQuality = (targetSection) => {
    setQualityModalOpen(false);
    if (targetSection === 'design') {
      setEditorMode('design');
    } else {
      setEditorMode('content');
      setActiveSection(targetSection);
    }
    setMobileView('edit');
  };

  const handleFixWithAi = async (issue) => {
    const action = issue.fixAction;
    if (!action) return;

    let nextResume = resume;

    if (action.type === 'apply-field') {
      nextResume = {
        ...resume,
        personalInfo: { ...resume.personalInfo, [action.field]: action.value },
      };
      updateResumeState(nextResume);
      showToast(`Updated ${action.field} safely.`);
    } else if (action.type === 'normalize-url') {
      const raw = String(resume.personalInfo?.[action.field] || '').trim();
      let fixed = raw;
      if (action.field === 'linkedin' && !raw.includes('.')) {
        fixed = `https://www.linkedin.com/in/${raw.replace(/^[@/]+/, '')}`;
      } else if (action.field === 'github' && !raw.includes('.')) {
        fixed = `https://github.com/${raw.replace(/^[@/]+/, '')}`;
      } else if (raw && !/^https?:\/\//i.test(raw)) {
        fixed = `https://${raw.replace(/^\/+/, '')}`;
      }
      nextResume = {
        ...resume,
        personalInfo: { ...resume.personalInfo, [action.field]: fixed },
      };
      updateResumeState(nextResume);
      showToast(`Normalized ${action.field} URL cleanly.`);
    } else if (action.type === 'normalize-project-url') {
      const targetProj = resume.projects?.[action.index];
      if (!targetProj) return;
      const raw = String(targetProj[action.field] || '').trim();
      let fixed = raw;
      if (action.field === 'githubLink' && raw && !raw.includes('.')) {
        fixed = `https://github.com/${raw.replace(/^[@/]+/, '')}`;
      } else if (raw && !/^https?:\/\//i.test(raw)) {
        fixed = `https://${raw.replace(/^\/+/, '')}`;
      }
      const nextProjects = resume.projects.map((p, idx) =>
        idx === action.index ? { ...p, [action.field]: fixed } : p
      );
      nextResume = { ...resume, projects: nextProjects };
      updateResumeState(nextResume);
      showToast('Normalized project link.');
    } else if (action.type === 'dedupe-skills') {
      const seen = new Set();
      const nextSkills = {};
      for (const [cat, list] of Object.entries(resume.skills || {})) {
        nextSkills[cat] = (Array.isArray(list) ? list : []).filter((item) => {
          const k = String(item).trim().toLowerCase();
          if (!k || seen.has(k)) return false;
          seen.add(k);
          return true;
        });
      }
      nextResume = { ...resume, skills: nextSkills };
      updateResumeState(nextResume);
      showToast('Removed duplicate skills.');
    } else if (action.type === 'improve-project') {
      const proj = resume.projects?.[action.index];
      if (!proj) return;
      const res = await aiService.improveProject(proj, resume.personalInfo?.professionalTitle || '');
      const nextProjects = resume.projects.map((p, idx) =>
        idx === action.index ? { ...p, projectDescription: res.improvedDescription } : p
      );
      nextResume = { ...resume, projects: nextProjects };
      updateResumeState(nextResume);
      showToast('Project description improved without fabricating details.');
    } else if (action.type === 'rewrite-experience') {
      const exp = resume.experience?.[action.index];
      if (!exp) return;
      const res = await aiService.rewriteProfessional(exp[action.field], 'experience');
      const nextExp = resume.experience.map((item, idx) =>
        idx === action.index ? { ...item, [action.field]: res.improvedText } : item
      );
      nextResume = { ...resume, experience: nextExp };
      updateResumeState(nextResume);
      showToast('Strengthened wording using action verbs.');
    } else if (action.type === 'switch-ats-classic') {
      const tpl = getTemplateBySlug('ats-classic');
      nextResume = {
        ...resume,
        templateSlug: 'ats-classic',
        settings: {
          ...resume.settings,
          primaryColor: tpl.defaultDesign.primaryColor,
          headingColor: tpl.defaultDesign.headingColor,
          textColor: tpl.defaultDesign.textColor,
        },
      };
      updateResumeState(nextResume);
      showToast('Switched to single-column ATS-Friendly Classic layout.');
    } else if (action.type === 'reset-typography') {
      nextResume = {
        ...resume,
        settings: {
          ...resume.settings,
          fontSize: 10.5,
          pageMargin: 14,
          lineSpacing: 1.45,
          sectionSpacing: 14,
        },
      };
      updateResumeState(nextResume);
      showToast('Normalized font size and A4 page margins.');
    }

    setTimeout(() => {
      runQualityEvaluation(nextResume, ignoredIssues);
    }, 120);
  };

  const handleProceedVerifiedDownload = async () => {
    const latestReport = await runQualityEvaluation(resume, ignoredIssues);
    if (latestReport.approvalState === 'ACTION REQUIRED') {
      showToast('Resolve critical errors before downloading.', 'error');
      return;
    }

    setExporting(true);
    setPdfError('');
    setPdfVerification(null);

    try {
      const rootEl = document.getElementById('resume-print-root');
      const res = await exportResumeToPdf(resume, rootEl);
      setPdfVerification(res.verification || null);

      if (res.verification && !res.verification.verified) {
        const msg = res.verification.errors?.[0] || 'PDF verification detected formatting or text issues.';
        setPdfError(msg);
        showToast(msg, 'error');
        return;
      }

      showToast(`Verified & Exported ${res.filename}`);
    } catch (err) {
      if (err.verification) {
        setPdfVerification(err.verification);
      }
      const msg = err.message || 'PDF generation or verification failed.';
      setPdfError(msg);
      showToast(msg, 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleProceedDocxDownload = async () => {
    const latestReport = await runQualityEvaluation(resume, ignoredIssues);
    if (latestReport.approvalState === 'ACTION REQUIRED') {
      showToast('Resolve critical errors before downloading DOCX.', 'error');
      return;
    }
    setExportingDocx(true);
    setDocxVerification(null);
    try {
      const res = await exportResumeToDocx(resume);
      setDocxVerification(res.verification);
      showToast(`Verified & Exported ${res.filename}`);
    } catch (err) {
      if (err.verification) setDocxVerification(err.verification);
      showToast(err.message || 'DOCX export failed.', 'error');
    } finally {
      setExportingDocx(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center space-y-3">
          <div className="w-9 h-9 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-500">Loading Resume Editor...</p>
        </div>
      </div>
    );
  }

  const renderSectionForm = () => {
    if (activeSection === 'personal') {
      return (
        <PersonalInfoForm
          data={resume.personalInfo}
          onChange={(personalInfo) => updateResumeState((prev) => ({ ...prev, personalInfo }))}
          onSaveSection={handleSectionSavedToast}
        />
      );
    }
    if (activeSection === 'summary') {
      return (
        <SummaryForm
          data={resume.summary}
          resume={resume}
          onChange={(summary) => updateResumeState((prev) => ({ ...prev, summary }))}
          onSaveSection={handleSectionSavedToast}
        />
      );
    }
    if (activeSection === 'skills') {
      return (
        <SkillsForm
          data={resume.skills}
          onChange={(skills) => updateResumeState((prev) => ({ ...prev, skills }))}
          onSaveSection={handleSectionSavedToast}
        />
      );
    }

    if (activeSection === 'education') {
      return (
        <EducationForm
          items={resume.education || []}
          onChange={(education) => updateResumeState((prev) => ({ ...prev, education }))}
          onSaveSection={handleSectionSavedToast}
        />
      );
    }

    if (activeSection === 'experience') {
      return (
        <ExperienceForm
          items={resume.experience || []}
          onChange={(experience) => updateResumeState((prev) => ({ ...prev, experience }))}
          onSaveSection={handleSectionSavedToast}
        />
      );
    }

    if (String(activeSection).startsWith('custom-')) {
      const customSec = (resume.customSections || []).find((cs) => cs.id === activeSection);
      if (!customSec) return null;
      return (
        <CustomSectionEditor
          key={customSec.id}
          section={customSec}
          onChange={(updatedSec) =>
            updateResumeState((prev) => ({
              ...prev,
              customSections: (prev.customSections || []).map((cs) =>
                cs.id === customSec.id ? updatedSec : cs
              ),
            }))
          }
          onSaveSection={handleSectionSavedToast}
        />
      );
    }

    const cfg = SECTION_CONFIGS[activeSection];
    if (!cfg) return null;

    return (
      <MultiEntrySection
        key={activeSection}
        title={cfg.title}
        subtitle={cfg.subtitle}
        items={resume[activeSection] || []}
        onChange={(nextItems) => updateResumeState((prev) => ({ ...prev, [activeSection]: nextItems }))}
        fields={cfg.fields}
        emptyItem={cfg.emptyItem}
        getSummaryTitle={cfg.getSummaryTitle}
        getSummarySubtitle={cfg.getSummarySubtitle}
        onSaveSection={handleSectionSavedToast}
        enableProjectAi={activeSection === 'projects'}
        targetRole={resume.personalInfo?.professionalTitle || ''}
      />
    );
  };

  return (
    <div className="h-screen flex flex-col bg-white overflow-hidden">
      <EditorToolbar
        resume={resume}
        onTitleChange={(title) => updateResumeState((prev) => ({ ...prev, title }))}
        onOpenTemplates={() => setTemplateModalOpen(true)}
        onSave={handleSave}
        onCheckQuality={handleOpenQualityGate}
        onDownloadPdf={handleOpenQualityGate}
        onPrint={printResume}
        saving={saving}
        exporting={exporting}
        hasUnsavedChanges={hasUnsavedChanges}
        isAuthenticated={isAuthenticated}
        onOpenAiTab={() => {
          setEditorMode('ai');
          setMobileView('edit');
        }}
      />

      {/* Mobile View Toggle */}
      <div className="no-print lg:hidden flex items-center justify-center gap-2 px-4 py-2 bg-slate-50 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setMobileView('edit')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold ${
            mobileView === 'edit' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border border-slate-200'
          }`}
        >
          <FileEdit className="w-3.5 h-3.5" />
          Edit Resume
        </button>
        <button
          type="button"
          onClick={() => setMobileView('preview')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold ${
            mobileView === 'preview' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border border-slate-200'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          Live Preview
        </button>
      </div>

      {/* Main Split Screen */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT PANEL: Editor Forms, Design, AI */}
        <div
          className={`no-print lg:col-span-5 xl:col-span-5 flex flex-col min-h-0 border-r border-slate-200 bg-slate-50/40 ${
            mobileView === 'edit' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Mode Tabs */}
          <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2.5 bg-white border-b border-slate-200">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEditorMode('content')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  editorMode === 'content'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <FileEdit className="w-3.5 h-3.5" />
                Content
              </button>
              <button
                type="button"
                onClick={() => setEditorMode('design')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  editorMode === 'design'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                Design
              </button>
              <button
                type="button"
                onClick={() => setEditorMode('ai')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  editorMode === 'ai'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                AI Coach
              </button>
            </div>

            <button
              type="button"
              onClick={handleLoadSampleData}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/70"
              title="Load sample Indian resume details for this template"
            >
              <Wand2 className="w-3 h-3" />
              Load Sample Resume
            </button>
          </div>

          {editorMode === 'content' && (
            <div className="px-4 py-3 bg-white border-b border-slate-200">
              <SectionTabs
                activeSection={activeSection}
                onSelectSection={setActiveSection}
                hiddenSections={resume.settings?.hiddenSections || []}
                onToggleHidden={handleToggleHiddenSection}
                activeOptionalSections={resume.settings?.activeOptionalSections || []}
                customSections={resume.customSections || []}
                onAddOptionalSection={handleAddOptionalSection}
                onRemoveOptionalSection={handleRemoveOptionalSection}
              />
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-4 sm:p-5">
            {editorMode === 'content' && renderSectionForm()}
            {editorMode === 'design' && (
              <DesignPanel
                settings={resume.settings}
                customSections={resume.customSections || []}
                onChange={(settings) => updateResumeState((prev) => ({ ...prev, settings }))}
                onResetDesign={handleResetDesign}
              />
            )}
            {editorMode === 'ai' && (
              <AIAssistantPanel resume={resume} onUpdateResume={updateResumeState} />
            )}
          </div>
        </div>

        {/* RIGHT PANEL: Real-time A4 Preview */}
        <div
          className={`lg:col-span-7 xl:col-span-7 min-h-0 flex flex-col ${
            mobileView === 'preview' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <LivePreviewPane resume={resume} />
        </div>
      </div>

      {/* Template Switcher Modal (Preserves All Entered Info) */}
      <TemplateGalleryModal
        isOpen={templateModalOpen}
        onClose={() => setTemplateModalOpen(false)}
        onSelectTemplate={handleTemplateSwitch}
        currentTemplateSlug={resume.templateSlug}
        title="Switch Resume Template"
        subtitle="Your entered personal details, experience, projects, and skills remain intact."
      />

      {/* Print-only resume DOM (rendered directly under body; hidden on screen) */}
      <PrintResumePortal resume={resume} />

      {/* Pre-Download Resume Quality Gate Modal */}
      <QualityReportModal
        isOpen={qualityModalOpen}
        onClose={() => setQualityModalOpen(false)}
        report={qualityReport}
        jobMatch={jobMatchResult}
        onRecheck={handleRecheckQuality}
        rechecking={recheckingQuality}
        onEditManually={handleEditManuallyFromQuality}
        onFixWithAi={handleFixWithAi}
        onIgnoreIssue={handleIgnoreIssue}
        onUnignoreIssue={handleUnignoreIssue}
        onConfirmLocation={handleConfirmLocation}
        onConfirmAddSkill={handleConfirmAddSkill}
        onProceedDownload={handleProceedVerifiedDownload}
        onProceedDocxDownload={handleProceedDocxDownload}
        exporting={exporting}
        exportingDocx={exportingDocx}
        pdfVerification={pdfVerification}
        pdfError={pdfError}
        docxVerification={docxVerification}
      />
    </div>
  );
}
