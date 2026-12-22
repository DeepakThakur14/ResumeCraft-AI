import { FileText, Layers, Award, Clock } from 'lucide-react';
import { calculateResumeCompleteness } from '../../utils/resumeHelpers';

export default function StatsCards({ resumes = [] }) {
  const totalResumes = resumes.length;
  const uniqueTemplates = new Set(resumes.map((r) => r.templateSlug)).size;
  const avgScore =
    totalResumes > 0
      ? Math.round(
          resumes.reduce((acc, r) => acc + calculateResumeCompleteness(r), 0) / totalResumes
        )
      : 0;
  const lastEdited =
    totalResumes > 0
      ? new Date(
          Math.max(...resumes.map((r) => new Date(r.updatedAt || r.createdAt || Date.now()).getTime()))
        ).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
      : '—';

  const stats = [
    {
      label: 'Total Resumes',
      value: totalResumes,
      icon: FileText,
      tone: 'bg-blue-50 text-blue-600 border-blue-100',
    },
    {
      label: 'Templates Used',
      value: `${uniqueTemplates} / 10`,
      icon: Layers,
      tone: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    },
    {
      label: 'Avg Completeness',
      value: `${avgScore}%`,
      icon: Award,
      tone: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    },
    {
      label: 'Last Activity',
      value: lastEdited,
      icon: Clock,
      tone: 'bg-slate-100 text-slate-700 border-slate-200',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-soft flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-medium text-slate-500">{stat.label}</p>
              <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{stat.value}</p>
            </div>
            <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${stat.tone}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
