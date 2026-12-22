import { useState, useEffect } from 'react';
import {
  Sparkles,
  Target,
  CheckCircle2,
  AlertTriangle,
  SpellCheck,
  Wand2,
  Info,
  Gauge,
} from 'lucide-react';
import { aiService } from '../../services/aiService';
import { useToast } from '../common/Toast';

export default function AIAssistantPanel({ resume, onUpdateResume }) {
  const { showToast } = useToast();
  const [aiStatus, setAiStatus] = useState({ configured: false, provider: 'fallback' });
  const [targetRole, setTargetRole] = useState(resume?.personalInfo?.professionalTitle || '');
  const [jobDescription, setJobDescription] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [busyAction, setBusyAction] = useState('');

  const [draftText, setDraftText] = useState('');
  const [improvedDraft, setImprovedDraft] = useState('');

  useEffect(() => {
    aiService
      .getStatus()
      .then((res) => setAiStatus(res))
      .catch(() => setAiStatus({ configured: false, provider: 'fallback' }));
  }, []);

  const handleAnalyzeAts = async () => {
    setBusyAction('ats');
    try {
      const res = await aiService.analyzeAts(resume, targetRole, jobDescription);
      setAnalysis(res);
      showToast(
        res.jobMatch?.evaluated
          ? 'Resume Quality & Job Match analysis updated!'
          : 'Resume Quality audited! Paste a Job Description for Job Match scoring.'
      );
    } catch (err) {
      showToast(err.message || 'Analysis failed', 'error');
    } finally {
      setBusyAction('');
    }
  };

  const handleGenerateSummary = async () => {
    setBusyAction('summary');
    try {
      const res = await aiService.generateSummary(resume);
      onUpdateResume((prev) => ({
        ...prev,
        summary: { ...prev.summary, professionalSummary: res.summary },
      }));
      showToast('Updated Professional Summary in your resume!');
    } catch (err) {
      showToast(err.message || 'Could not generate summary', 'error');
    } finally {
      setBusyAction('');
    }
  };

  const handleDraftTransform = async (mode) => {
    if (!draftText.trim()) {
      showToast('Paste a sentence or project note first.', 'info');
      return;
    }
    setBusyAction(mode);
    try {
      const res =
        mode === 'grammar'
          ? await aiService.fixGrammar(draftText)
          : mode === 'project'
          ? await aiService.improveProject(
              { projectName: 'Project', projectDescription: draftText },
              targetRole
            )
          : await aiService.rewriteProfessional(draftText, 'experience');
      setImprovedDraft(res.improvedText || res.improvedDescription || '');
    } catch (err) {
      showToast(err.message || 'AI rewrite failed', 'error');
    } finally {
      setBusyAction('');
    }
  };

  const qr = analysis?.qualityReport;
  const jm = analysis?.jobMatch;

  return (
    <div className="space-y-6">
      {/* Header & Provider Indicator */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-blue-600" />
            AI Writing Coach &amp; Job Match
          </h3>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
              aiStatus.configured
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            {aiStatus.configured ? `${aiStatus.provider} Live AI` : 'Deterministic + Fallback'}
          </span>
        </div>

        {!aiStatus.configured && (
          <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 p-3 flex items-start gap-2.5 text-xs text-amber-900">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">External AI API key not configured</p>
              <p className="text-amber-800/90 mt-0.5">
                All numeric scores come strictly from deterministic validation rules (never LLM guesses). Add{' '}
                <code className="font-mono bg-amber-100 px-1 rounded">OPENAI_API_KEY</code> or{' '}
                <code className="font-mono bg-amber-100 px-1 rounded">GEMINI_API_KEY</code> in{' '}
                <code className="font-mono bg-amber-100 px-1 rounded">backend/.env</code> for LLM phrasing polish.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Deterministic Resume Quality & Job Match */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Gauge className="w-4 h-4 text-blue-600" />
          <h4 className="text-sm font-bold text-slate-900">Resume Quality &amp; Job Description Match</h4>
        </div>

        <div className="space-y-2.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Target Role</label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Full Stack Software Engineer"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Job Description <span className="font-normal text-slate-400">(Required for Job Match Score)</span>
            </label>
            <textarea
              rows={3}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste target job requirements to evaluate Job Match Score (left blank = Not Evaluated)..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleAnalyzeAts}
              disabled={Boolean(busyAction)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Target className="w-3.5 h-3.5" />
              {busyAction === 'ats' ? 'Evaluating...' : 'Evaluate Quality & Match'}
            </button>
            <button
              type="button"
              onClick={handleGenerateSummary}
              disabled={Boolean(busyAction)}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {busyAction === 'summary' ? 'Generating...' : 'Auto Summary'}
            </button>
          </div>
        </div>

        {qr && (
          <div className="pt-3 border-t border-slate-100 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl p-3 bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-semibold text-slate-500">Resume Quality Score</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-0.5 tabular-nums">
                  {qr.overallScore}/100
                </p>
                <p className="text-[11px] font-medium text-slate-600 mt-0.5">
                  {qr.approvalState}
                  {qr.atsProfile?.profileLabel ? ` • ${qr.atsProfile.profileLabel}` : ''}
                </p>
                {qr.atsProfile?.evaluatedCriteria?.length > 0 && (
                  <p className="text-[10px] text-slate-500 mt-1">
                    Evaluated: {qr.atsProfile.evaluatedCriteria.join(', ')}
                  </p>
                )}
              </div>
              <div className="rounded-xl p-3 bg-slate-50 border border-slate-200">
                <p className="text-[11px] font-semibold text-slate-500">Job Match Score</p>
                {jm?.evaluated ? (
                  <>
                    <p className="text-2xl font-extrabold text-blue-700 mt-0.5 tabular-nums">
                      {jm.matchScore}/100
                    </p>
                    <p className="text-[11px] font-medium text-slate-600 mt-0.5">JD Evaluated</p>
                  </>
                ) : (
                  <>
                    <p className="text-sm font-bold text-slate-600 mt-2">Not Evaluated</p>
                    <p className="text-[11px] text-slate-400">Paste JD above to score</p>
                  </>
                )}
              </div>
            </div>

            {jm?.evaluated && (
              <div className="space-y-2.5 text-xs">
                <p className="text-[11px] text-slate-500">{jm.disclaimer}</p>
                {jm.matchedRequirements?.length > 0 && (
                  <div className="space-y-1">
                    <p className="font-bold text-emerald-800">Matched Requirements</p>
                    {jm.matchedRequirements.map((item, idx) => (
                      <p key={idx} className="flex items-start gap-1.5 text-slate-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </p>
                    ))}
                  </div>
                )}
                {jm.partiallyMatchedRequirements?.length > 0 && (
                  <div className="space-y-1">
                    <p className="font-bold text-amber-800">Partially Matched</p>
                    {jm.partiallyMatchedRequirements.map((item, idx) => (
                      <p key={idx} className="flex items-start gap-1.5 text-slate-700">
                        <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </p>
                    ))}
                  </div>
                )}
                {jm.missingRequirements?.length > 0 && (
                  <div className="space-y-1">
                    <p className="font-bold text-rose-800 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Missing Requirements (Add only if practiced)
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {jm.missingRequirements.map((kw, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-900 text-[11px] font-medium"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Writing & Grammar Workbench */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
        <div>
          <h4 className="text-sm font-bold text-slate-900">Writing &amp; Grammar Workbench</h4>
          <p className="text-xs text-slate-500">
            Improve descriptions, grammar, or weak bullet points without inventing experience or skills.
          </p>
        </div>

        <textarea
          rows={3}
          value={draftText}
          onChange={(e) => setDraftText(e.target.value)}
          placeholder="e.g. Made a website using HTML and CSS..."
          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleDraftTransform('grammar')}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
          >
            <SpellCheck className="w-3.5 h-3.5" />
            Fix Grammar
          </button>
          <button
            type="button"
            onClick={() => handleDraftTransform('rewrite')}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
          >
            <Wand2 className="w-3.5 h-3.5" />
            Action Verbs
          </button>
          <button
            type="button"
            onClick={() => handleDraftTransform('project')}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Project Bullets
          </button>
        </div>

        {improvedDraft && (
          <div className="space-y-1.5 pt-1">
            <label className="text-[11px] font-semibold text-emerald-700">
              Editable Suggestion:
            </label>
            <textarea
              rows={3}
              value={improvedDraft}
              onChange={(e) => setImprovedDraft(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50/40 text-xs text-slate-800"
            />
          </div>
        )}
      </div>
    </div>
  );
}
