import { Link } from 'react-router-dom';
import { FileText, Sparkles, ShieldCheck, Globe } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="no-print border-t border-slate-200 bg-slate-50/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
                <FileText className="w-4 h-4" />
              </div>
              <span className="text-lg font-bold text-slate-900">ResumeCraft AI</span>
            </Link>
            <p className="mt-3 text-sm text-slate-600 max-w-md leading-relaxed">
              Create recruiter-approved, ATS-friendly resumes in minutes. Switch seamlessly across 10 professionally engineered A4 templates, optimize with AI, and export pixel-perfect PDFs.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Private & Secure Data
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-blue-600" />
                ATS-Ready Formatting
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-indigo-600" />
                True A4 Vector PDF
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-3">Product</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/templates" className="hover:text-blue-600 transition-colors">
                  Resume Templates
                </Link>
              </li>
              <li>
                <Link to="/editor/new" className="hover:text-blue-600 transition-colors">
                  Live Resume Editor
                </Link>
              </li>
              <li>
                <a href="/#features" className="hover:text-blue-600 transition-colors">
                  AI Writing Assistant
                </a>
              </li>
              <li>
                <a href="/#how-it-works" className="hover:text-blue-600 transition-colors">
                  How It Works
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-3">Account</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/login" className="hover:text-blue-600 transition-colors">
                  Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-blue-600 transition-colors">
                  Create Free Account
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-blue-600 transition-colors">
                  My Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} ResumeCraft AI. Built for ambitious job seekers.</p>
          <p>Precision A4 Layouts &bull; Instant Template Switching &bull; Secure Cloud Persistence</p>
        </div>
      </div>
    </footer>
  );
}
