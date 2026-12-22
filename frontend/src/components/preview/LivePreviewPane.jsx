import { useState, useRef, useEffect } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Layers,
  File,
  RotateCcw,
} from 'lucide-react';
import A4PageRenderer from './A4PageRenderer';
import Modal from '../common/Modal';

export default function LivePreviewPane({ resume }) {
  const containerRef = useRef(null);
  const [zoom, setZoom] = useState(0.76);
  const [autoFit, setAutoFit] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState('all'); // 'all' | 'single'
  const [fullPageModalOpen, setFullPageModalOpen] = useState(false);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  useEffect(() => {
    if (!autoFit) return;
    const calcFit = () => {
      if (!containerRef.current) return;
      const avail = containerRef.current.clientWidth - 48;
      if (avail > 100) {
        const fitted = Math.min(1, Math.max(0.36, avail / 794));
        setZoom(Number(fitted.toFixed(2)));
      }
    };
    calcFit();
    const obs = new ResizeObserver(calcFit);
    if (containerRef.current) obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, [autoFit]);

  const handleZoomOut = () => {
    setAutoFit(false);
    setZoom((z) => Math.max(0.4, Number((z - 0.1).toFixed(2))));
  };

  const handleZoomIn = () => {
    setAutoFit(false);
    setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))));
  };

  const handleResetFit = () => {
    setAutoFit(true);
  };

  const shownPagesCount = viewMode === 'single' ? 1 : totalPages;
  const scaledHeight = Math.round(shownPagesCount * 1123 * zoom + Math.max(0, shownPagesCount - 1) * 24 * zoom);

  return (
    <div className="flex flex-col h-full bg-slate-100/90">
      {/* Preview Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white border-b border-slate-200">
        {/* Page Controls */}
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
                viewMode === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Show all pages"
            >
              <Layers className="w-3.5 h-3.5" />
              All ({totalPages})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('single')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
                viewMode === 'single' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Single page view"
            >
              <File className="w-3.5 h-3.5" />
              Page
            </button>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-1 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-1.5 py-1">
              <button
                type="button"
                onClick={() => {
                  setViewMode('single');
                  setCurrentPage((p) => Math.max(1, p - 1));
                }}
                disabled={currentPage <= 1}
                className="p-0.5 rounded hover:bg-slate-200 disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-1.5 tabular-nums">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => {
                  setViewMode('single');
                  setCurrentPage((p) => Math.min(totalPages, p + 1));
                }}
                disabled={currentPage >= totalPages}
                className="p-0.5 rounded hover:bg-slate-200 disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleZoomOut}
            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 border border-slate-200 bg-white"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold text-slate-700 w-12 text-center tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 border border-slate-200 bg-white"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleResetFit}
            className={`px-2 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              autoFit
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
            title="Fit to pane width"
          >
            <RotateCcw className="w-3.5 h-3.5 inline mr-1" />
            Fit
          </button>
          <button
            type="button"
            onClick={() => setFullPageModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Full Preview</span>
          </button>
        </div>
      </div>

      {/* Scrollable Canvas */}
      <div ref={containerRef} className="flex-1 overflow-auto p-6 flex justify-center items-start">
        <div
          style={{
            width: `${Math.round(794 * zoom)}px`,
            minHeight: `${scaledHeight}px`,
          }}
        >
          <div
            className="origin-top-left"
            style={{
              width: '794px',
              transform: `scale(${zoom})`,
            }}
          >
            <A4PageRenderer
              id="resume-print-root"
              resume={resume}
              activePage={viewMode === 'single' ? currentPage : null}
              onPageCountChange={setTotalPages}
            />
          </div>
        </div>
      </div>

      {/* Full-Page Modal Preview */}
      <Modal
        isOpen={fullPageModalOpen}
        onClose={() => setFullPageModalOpen(false)}
        title={resume?.title || 'Full A4 Resume Preview'}
        subtitle={`${totalPages} A4 ${totalPages === 1 ? 'page' : 'pages'} • Exact print & PDF layout`}
        maxWidth="max-w-5xl"
      >
        <div className="bg-slate-100 rounded-xl p-6 overflow-auto flex justify-center">
          <div className="origin-top" style={{ width: '794px' }}>
            <A4PageRenderer resume={resume} />
          </div>
        </div>
      </Modal>
    </div>
  );
}
