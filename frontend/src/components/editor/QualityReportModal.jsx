import { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShieldCheck,
  Sparkles,
  Edit3,
  EyeOff,
  RotateCcw,
  Download,
  Loader2,
  FileCheck2,
  Info,
  MapPin,
  FileText,
  Target,
  WifiOff,
} from 'lucide-react';
import Modal from '../common/Modal';

const STATUS_BADGES = {
  PASSED: {
    label: 'PASSED',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  'NEEDS IMPROVEMENT': {
    label: 'NEEDS IMPROVEMENT',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: AlertTriangle,
  },
  'CRITICAL ERROR': {
    label: 'CRITICAL ERROR',
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: XCircle,
  },
  'NOT APPLICABLE': {
    label: 'NOT APPLICABLE',
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
    icon: Info,
  },
  'VERIFICATION UNAVAILABLE': {
    label: 'VERIFICATION UNAVAILABLE',
    classes: 'bg-slate-100 text-slate-700 border-slate-300',
    icon: WifiOff,
  },
};

const APPROVAL_STYLES = {
  READY: {
    banner: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    badge: 'bg-emerald-600 text-white',
    description: 'No critical errors. The resume passed required structural checks and is ready to export.',
  },
  'NEEDS IMPROVEMENT': {
    banner: 'bg-amber-50 border-amber-200 text-amber-900',
    badge: 'bg-amber-500 text-white',
    description:
      'Warnings exist, though there are no critical blockers. Review warnings below or proceed to download.',
  },
  'ACTION REQUIRED': {
    banner: 'bg-rose-50 border-rose-200 text-rose-900',
    badge: 'bg-rose-600 text-white',
    description:
      'Critical issues (missing/invalid name, invalid required email, or broken layout/integrity) must be fixed before downloading.',
  },
};

export default function QualityReportModal({
  isOpen,
  onClose,
  report,
  jobMatch,
  onRecheck,
  rechecking = false,
  onEditManually,
  onFixWithAi,
  onIgnoreIssue,
  onUnignoreIssue,
  onConfirmLocation,
  onConfirmAddSkill,
  onProceedDownload,
  onProceedDocxDownload,
  exporting,
  exportingDocx = false,
  pdfVerification,
  pdfError,
  docxVerification,
}) {
  const [fixingId, setFixingId] = useState('');
  const [localJd, setLocalJd] = useState('');

  if (!isOpen || !report) return null;

  const approvalStyle = APPROVAL_STYLES[report.approvalState] || APPROVAL_STYLES['NEEDS IMPROVEMENT'];
  const downloadBlocked = report.approvalState === 'ACTION REQUIRED';
  const analyzedLabel = report.analyzedAt
    ? new Date(report.analyzedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : 'Just now';

  const handleAiFixClick = async (issue) => {
    setFixingId(issue.id);
    try {
      await onFixWithAi(issue);
    } finally {
      setFixingId('');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Your Resume Quality Report"
      subtitle={`Deterministic pre-download validation • Last analyzed: ${analyzedLabel}`}
      maxWidth="max-w-5xl"
    >
      <div className="space-y-6">
        {/* Top Score & Approval Dashboard Card */}
        <div className={`rounded-2xl border p-5 ${approvalStyle.banner}`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className={`px-3 py-1 rounded-full text-xs font-bold tracking-wide ${approvalStyle.badge}`}>
                  {report.approvalState}
                </span>
                {report.atsProfile?.profileLabel && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/80 text-slate-800 border border-slate-300/70">
                    {report.atsProfile.profileLabel} Mode
                  </span>
                )}
                <span className="text-xs font-semibold opacity-80">
                  {report.passedChecks?.length || 0} passed &bull; {report.warnings?.length || 0} warning(s) &bull;{' '}
                  {report.criticalErrors?.length || 0} critical
                </span>
              </div>
              {report.atsProfile?.evaluatedCriteria?.length > 0 && (
                <p className="text-[11px] text-slate-700 font-medium">
                  Evaluated Criteria ({report.atsProfile.profileLabel}):{' '}
                  <span className="font-normal">{report.atsProfile.evaluatedCriteria.join(' • ')}</span>
                </p>
              )}
              <p className="text-sm font-medium leading-relaxed">{approvalStyle.description}</p>
              <p className="text-[11px] opacity-80 flex items-start gap-1.5">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{report.scoreNote}</span>
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {/* Resume Quality Score Gauge */}
              <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3.5 text-center shadow-sm min-w-[148px]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Resume Quality</p>
                <p className="text-3xl font-extrabold text-slate-900 mt-0.5 tabular-nums">
                  {report.overallScore}
                  <span className="text-sm font-semibold text-slate-400">/100</span>
                </p>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      report.overallScore >= 85
                        ? 'bg-emerald-500'
                        : report.overallScore >= 65
                        ? 'bg-amber-500'
                        : 'bg-rose-500'
                    }`}
                    style={{ width: `${report.overallScore}%` }}
                  />
                </div>
              </div>

              {/* Separate Job Match Score Gauge */}
              <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3.5 text-center shadow-sm min-w-[148px]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Job Match Score</p>
                {jobMatch?.evaluated ? (
                  <>
                    <p className="text-3xl font-extrabold text-blue-700 mt-0.5 tabular-nums">
                      {jobMatch.matchScore}
                      <span className="text-sm font-semibold text-slate-400">/100</span>
                    </p>
                    <p className="text-[10px] text-slate-500 mt-1">JD Evaluated</p>
                  </>
                ) : (
                  <>
                    <p className="text-sm font-bold text-slate-500 mt-2.5">Not Evaluated</p>
                    <p className="text-[10px] text-slate-400 mt-1">No JD provided</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Location & Skill Confirmations (Never auto-modified) */}
        {report.locationConfirmations?.length > 0 && (
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 space-y-2">
            {report.locationConfirmations.map((loc, i) => (
              <div key={i} className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-start gap-2 text-blue-950">
                  <MapPin className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">
                      Confirm normalized location ({loc.provider}): &ldquo;{loc.normalizedLocation}&rdquo;
                    </p>
                    <p className="text-blue-800">
                      Original input &ldquo;{loc.original}&rdquo; matched {[loc.city, loc.state, loc.country].filter(Boolean).join(', ')}. We never overwrite your text automatically.
                    </p>
                  </div>
                </div>
                {onConfirmLocation && (
                  <button
                    type="button"
                    onClick={() => onConfirmLocation(loc)}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
                  >
                    Confirm Location
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {report.skillConfirmations?.length > 0 && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-indigo-950">
              <p className="font-bold">Projects mention technologies not yet listed in Skills:</p>
              <p className="text-indigo-800 mt-0.5">
                Confirm any skills you actually possess (never auto-added):{' '}
                <strong>{report.skillConfirmations.join(', ')}</strong>
              </p>
            </div>
            {onConfirmAddSkill && (
              <div className="flex flex-wrap gap-1.5">
                {report.skillConfirmations.map((sk) => (
                  <button
                    key={sk}
                    type="button"
                    onClick={() => onConfirmAddSkill(sk)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-700 font-semibold hover:bg-indigo-100"
                  >
                    + Confirm {sk}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Category Breakdown with Passed/Failed/Recommendations */}
        <div>
          <h4 className="text-sm font-bold text-slate-900 mb-3">Category Breakdown</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {report.categories.map((cat) => {
              const badge = STATUS_BADGES[cat.status] || STATUS_BADGES['NEEDS IMPROVEMENT'];
              const StatusIcon = badge.icon;
              return (
                <div
                  key={cat.key}
                  className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{cat.label}</span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${badge.classes}`}
                      >
                        <StatusIcon className="w-3 h-3" />
                        {badge.label}
                      </span>
                    </div>

                    <div className="mt-2 space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>{cat.applicable ? 'Category Score' : 'Not Applicable'}</span>
                        <span className="font-bold text-slate-900 tabular-nums">
                          {cat.applicable ? `${cat.score} / ${cat.max}` : 'N/A'}
                        </span>
                      </div>
                      {cat.applicable && (
                        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              cat.status === 'PASSED'
                                ? 'bg-emerald-500'
                                : cat.status === 'NEEDS IMPROVEMENT'
                                ? 'bg-amber-500'
                                : cat.status === 'VERIFICATION UNAVAILABLE'
                                ? 'bg-slate-400'
                                : 'bg-rose-500'
                            }`}
                            style={{ width: `${cat.max > 0 ? Math.round((cat.score / cat.max) * 100) : 0}%` }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Per-Category Passed / Failed / Recommendations */}
                    <div className="mt-3 space-y-1 text-[11px]">
                      {(cat.passedChecks || []).slice(0, 3).map((pc, i) => (
                        <p key={`p-${i}`} className="text-emerald-700 flex items-start gap-1.5">
                          <CheckCircle2 className="w-3 h-3 shrink-0 mt-0.5" />
                          <span>{pc}</span>
                        </p>
                      ))}
                      {(cat.failedChecks || []).slice(0, 3).map((fc, i) => (
                        <p key={`f-${i}`} className="text-rose-700 flex items-start gap-1.5">
                          <XCircle className="w-3 h-3 shrink-0 mt-0.5" />
                          <span>{fc}</span>
                        </p>
                      ))}
                      {(cat.recommendations || []).slice(0, 2).map((rc, i) => (
                        <p key={`r-${i}`} className="text-slate-500 flex items-start gap-1.5">
                          <Info className="w-3 h-3 shrink-0 mt-0.5" />
                          <span>{rc}</span>
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Actionable Issues */}
        {report.issues.length > 0 ? (
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-slate-900">
              Validation Issues &amp; Recommendations ({report.issues.length})
            </h4>
            <div className="space-y-3">
              {report.issues.map((issue) => {
                const isCritical = issue.severity === 'critical';
                const isIgnored = issue.ignored;

                return (
                  <div
                    key={issue.id}
                    className={`rounded-xl border p-4 transition-all ${
                      isIgnored
                        ? 'border-slate-200 bg-slate-50 opacity-70'
                        : isCritical
                        ? 'border-rose-200 bg-rose-50/40'
                        : 'border-amber-200 bg-amber-50/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      {isCritical ? (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      )}
                      <h5 className="text-sm font-bold text-slate-900">{issue.title}</h5>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                        {issue.categoryLabel}
                      </span>
                      {isIgnored && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                          Ignored
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs text-slate-700">
                      <div className="bg-white/80 rounded-lg p-2.5 border border-slate-200/70">
                        <p className="font-bold text-slate-900 mb-0.5">What is wrong?</p>
                        <p>{issue.what}</p>
                      </div>
                      <div className="bg-white/80 rounded-lg p-2.5 border border-slate-200/70">
                        <p className="font-bold text-slate-900 mb-0.5">Why fix it?</p>
                        <p>{issue.why}</p>
                      </div>
                      <div className="bg-white/80 rounded-lg p-2.5 border border-slate-200/70">
                        <p className="font-bold text-slate-900 mb-0.5">How to improve</p>
                        <p>{issue.how}</p>
                      </div>
                    </div>

                    {issue.suggestedReplacement && (
                      <div className="mt-2.5 rounded-lg bg-white border border-blue-200 px-3 py-2 text-xs">
                        <span className="font-bold text-blue-800">Suggested Fix: </span>
                        <span className="text-slate-700">{issue.suggestedReplacement}</span>
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {issue.canFixWithAi && !isIgnored && (
                        <button
                          type="button"
                          onClick={() => handleAiFixClick(issue)}
                          disabled={fixingId === issue.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60"
                        >
                          {fixingId === issue.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          {fixingId === issue.id ? 'Fixing...' : 'Fix with AI'}
                        </button>
                      )}
                      {issue.targetSection && (
                        <button
                          type="button"
                          onClick={() => onEditManually(issue.targetSection)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit Manually
                        </button>
                      )}
                      {!isCritical && (
                        <button
                          type="button"
                          onClick={() => (isIgnored ? onUnignoreIssue(issue.id) : onIgnoreIssue(issue.id))}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200/70"
                        >
                          <EyeOff className="w-3.5 h-3.5" />
                          {isIgnored ? 'Undo Ignore' : 'Ignore'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 flex items-center gap-3 text-sm text-emerald-900">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>All category checks passed with zero critical errors or warnings.</span>
          </div>
        )}

        {/* Job Description Match Evaluator (Optional) */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-blue-600" />
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Optional Job Description Match Evaluation
              </h4>
            </div>
            <span className="text-[11px] font-semibold text-slate-500">
              {jobMatch?.evaluated ? `Match Score: ${jobMatch.matchScore}/100` : 'Status: Not Evaluated'}
            </span>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <textarea
              rows={2}
              value={localJd}
              onChange={(e) => setLocalJd(e.target.value)}
              placeholder="Paste a target job description here if you want a separate Job Match Score..."
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={() => onRecheck(localJd)}
              disabled={rechecking}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 shrink-0 disabled:opacity-60"
            >
              {rechecking ? 'Evaluating...' : 'Evaluate Match'}
            </button>
          </div>
          {jobMatch?.evaluated && (
            <div className="space-y-2 text-xs bg-white rounded-xl border border-slate-200 p-3">
              <p className="text-[11px] text-slate-500">{jobMatch.disclaimer}</p>
              {jobMatch.matchedRequirements?.length > 0 && (
                <p className="text-emerald-800">
                  <strong>Matched:</strong> {jobMatch.matchedRequirements.join('; ')}
                </p>
              )}
              {jobMatch.partiallyMatchedRequirements?.length > 0 && (
                <p className="text-amber-800">
                  <strong>Partially Matched:</strong> {jobMatch.partiallyMatchedRequirements.join('; ')}
                </p>
              )}
              {jobMatch.missingRequirements?.length > 0 && (
                <p className="text-rose-800">
                  <strong>Missing:</strong> {jobMatch.missingRequirements.join('; ')}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Post-Generation PDF & DOCX Verification Panels */}
        {(pdfVerification || pdfError) && (
          <div
            className={`rounded-2xl border p-4 space-y-3 ${
              pdfError || !pdfVerification?.verified
                ? 'border-rose-200 bg-rose-50/60'
                : 'border-emerald-200 bg-emerald-50/60'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileCheck2
                  className={`w-5 h-5 ${
                    pdfError || !pdfVerification?.verified ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                />
                <h4 className="text-sm font-bold text-slate-900">
                  {pdfError || !pdfVerification?.verified
                    ? 'Post-Generation PDF Verification Failed'
                    : 'Post-Generation PDF Verification Passed'}
                </h4>
              </div>
              {pdfVerification && (
                <span className="text-xs font-semibold text-slate-600">
                  Pages: {pdfVerification.pdfPageCount} / {pdfVerification.expectedPageCount} &bull;{' '}
                  {pdfVerification.extractedCharCount || 0} extracted chars
                </span>
              )}
            </div>
            {pdfError && <p className="text-xs font-medium text-rose-700">{pdfError}</p>}
            {pdfVerification && Array.isArray(pdfVerification.checks) ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                {pdfVerification.checks.map((chk) => {
                  const badge = STATUS_BADGES[chk.status] || STATUS_BADGES['VERIFICATION UNAVAILABLE'];
                  const Icon = badge.icon;
                  return (
                    <div
                      key={chk.key}
                      className="flex flex-col justify-between gap-1 bg-white/85 rounded-lg p-2.5 border border-slate-200/70"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-semibold text-slate-900">{chk.label}</span>
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold border shrink-0 ${badge.classes}`}
                        >
                          <Icon className="w-2.5 h-2.5" />
                          {badge.label}
                        </span>
                      </div>
                      {chk.detail && <p className="text-[11px] text-slate-600 leading-snug">{chk.detail}</p>}
                    </div>
                  );
                })}
              </div>
            ) : pdfVerification ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                {[
                  { key: 'fileGenerated', label: 'PDF file generated' },
                  { key: 'namePresent', label: 'Candidate name extracted' },
                  { key: 'contactPresent', label: 'Contact info extracted' },
                  { key: 'educationPresent', label: 'Education details extracted' },
                  { key: 'skillsPresent', label: 'Skills extracted' },
                  { key: 'projectsPresent', label: 'Project details extracted' },
                  { key: 'allSectionsExist', label: 'All headings present' },
                  { key: 'selectableText', label: 'Text is selectable' },
                  { key: 'readingOrderCorrect', label: 'Reading order verified' },
                  { key: 'noTextOverlaps', label: 'No text overlaps' },
                  { key: 'pageCountMatches', label: `Page count matches (${pdfVerification.pdfPageCount})` },
                ].map((item) => {
                  const ok = Boolean(pdfVerification[item.key]);
                  return (
                    <div
                      key={item.key}
                      className="flex items-center gap-2 bg-white/80 rounded-lg px-2.5 py-1.5 border border-slate-200/70"
                    >
                      {ok ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                      )}
                      <span className={ok ? 'text-slate-800' : 'text-rose-700 font-semibold'}>{item.label}</span>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        )}

        {docxVerification && (
          <div
            className={`rounded-2xl border p-4 space-y-2 text-xs ${
              docxVerification.verified ? 'border-emerald-200 bg-emerald-50/50' : 'border-rose-200 bg-rose-50/50'
            }`}
          >
            <p className="font-bold text-slate-900">
              {docxVerification.verified
                ? `DOCX Text Extraction Verified (${docxVerification.extractedCharCount} chars)`
                : 'DOCX Text Verification Failed'}
            </p>
            {docxVerification.errors?.length > 0 && (
              <p className="text-rose-700">{docxVerification.errors.join('; ')}</p>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onRecheck(localJd)}
            disabled={rechecking}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {rechecking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
            Recheck
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Close
            </button>

            {onProceedDocxDownload && (
              <button
                type="button"
                onClick={onProceedDocxDownload}
                disabled={downloadBlocked || exportingDocx}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {exportingDocx ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                )}
                {exportingDocx ? 'Verifying DOCX...' : 'Download DOCX'}
              </button>
            )}

            <button
              type="button"
              onClick={onProceedDownload}
              disabled={downloadBlocked || exporting}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                report.approvalState === 'NEEDS IMPROVEMENT'
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {exporting
                ? 'Generating & Verifying PDF...'
                : downloadBlocked
                ? 'Resolve Critical Errors First'
                : report.approvalState === 'NEEDS IMPROVEMENT'
                ? 'Download PDF Anyway'
                : 'Download Verified PDF'}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
