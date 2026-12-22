import { useState } from 'react';
import { Sparkles, Check, Wand2, SpellCheck } from 'lucide-react';
import { aiService } from '../../../services/aiService';
import { useToast } from '../../common/Toast';

export default function SummaryForm({ data = {}, resume, onChange, onSaveSection }) {
  const { showToast } = useToast();
  const [aiBusy, setAiBusy] = useState('');

  const handleGenerateSummary = async () => {
    setAiBusy('summary');
    try {
      const res = await aiService.generateSummary(resume);
      onChange({ ...data, professionalSummary: res.summary });
      showToast(
        res.mode === 'ai'
          ? 'Generated tailored summary with AI!'
          : 'Generated summary using smart profile synthesis (AI key optional).'
      );
    } catch (err) {
      showToast(err.message || 'Could not generate summary', 'error');
    } finally {
      setAiBusy('');
    }
  };

  const handleImproveText = async (field, action) => {
    const currentText = data[field] || '';
    if (!currentText.trim()) {
      showToast('Enter some text first before optimizing.', 'info');
      return;
    }
    setAiBusy(`${field}-${action}`);
    try {
      const res =
        action === 'grammar'
          ? await aiService.fixGrammar(currentText)
          : await aiService.rewriteProfessional(currentText, 'summary');
      onChange({ ...data, [field]: res.improvedText });
      showToast(action === 'grammar' ? 'Grammar & spelling corrected!' : 'Writing polished!');
    } catch (err) {
      showToast(err.message || 'AI optimization failed', 'error');
    } finally {
      setAiBusy('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">Professional Summary & Objective</h3>
          <p className="text-xs text-slate-500">Highlight your core background, strengths, and career goals.</p>
        </div>
        <button
          type="button"
          onClick={() => onSaveSection && onSaveSection('Professional Summary')}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
        >
          <Check className="w-3.5 h-3.5" />
          Save Section
        </button>
      </div>

      {/* Professional Summary */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-semibold text-slate-700">Professional Summary</label>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleGenerateSummary}
              disabled={Boolean(aiBusy)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 disabled:opacity-50"
            >
              <Sparkles className="w-3 h-3" />
              {aiBusy === 'summary' ? 'Generating...' : 'AI Summary Generator'}
            </button>
            <button
              type="button"
              onClick={() => handleImproveText('professionalSummary', 'grammar')}
              disabled={Boolean(aiBusy)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50"
            >
              <SpellCheck className="w-3 h-3" />
              Fix Grammar
            </button>
            <button
              type="button"
              onClick={() => handleImproveText('professionalSummary', 'rewrite')}
              disabled={Boolean(aiBusy)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50"
            >
              <Wand2 className="w-3 h-3" />
              Polish Tone
            </button>
          </div>
        </div>
        <textarea
          rows={4}
          value={data.professionalSummary || ''}
          onChange={(e) => onChange({ ...data, professionalSummary: e.target.value })}
          placeholder="Experienced Full Stack Engineer specializing in React, Node.js, and scalable SQL systems..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Career Objective */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-700">
            Career Objective <span className="font-normal text-slate-400">(Ideal for freshers & career switchers)</span>
          </label>
          <button
            type="button"
            onClick={() => handleImproveText('careerObjective', 'grammar')}
            disabled={Boolean(aiBusy)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-50"
          >
            <SpellCheck className="w-3 h-3" />
            Fix Grammar
          </button>
        </div>
        <textarea
          rows={3}
          value={data.careerObjective || ''}
          onChange={(e) => onChange({ ...data, careerObjective: e.target.value })}
          placeholder="Seeking a challenging software engineering role to build reliable cloud-native applications..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>
    </div>
  );
}
