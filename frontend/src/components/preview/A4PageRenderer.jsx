import { useLayoutEffect, useMemo, useRef, useState, useEffect } from 'react';
import { buildTemplateLayout } from '../templates/TemplateRenderer';
import { DEFAULT_DESIGN_SETTINGS } from '../../constants/defaultResume';

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;
const SAFE_A4_PRINT_HEIGHT_PX = 1116; // matches 296.5mm print height (~1120px) with 4px safety buffer
const MM_TO_PX = 3.7795275591;

function getSectionPrefix(blockId = '') {
  return String(blockId).replace(/-\d+$/, '');
}

function paginateBlocks(blocks, heights, firstPageHeaderHeight, maxBodyHeight, sectionSpacing) {
  if (!blocks || blocks.length === 0) {
    return { pages: [[]], effectiveGap: sectionSpacing };
  }

  const runPass = (gapPx) => {
    const pages = [];
    let current = [];
    let usedHeight = firstPageHeaderHeight;
    let prevSection = null;

    blocks.forEach((block, idx) => {
      const h = heights[idx] || 0;
      const sec = getSectionPrefix(block.id);
      const gap = current.length > 0 && prevSection && prevSection !== sec ? gapPx : 0;

      const fitsCurrent = usedHeight + gap + h <= maxBodyHeight;
      if (fitsCurrent || (current.length === 0 && pages.length > 0) || (current.length === 0 && usedHeight === 0)) {
        current.push(idx);
        usedHeight += gap + h;
        prevSection = sec;
      } else {
        if (current.length > 0) {
          pages.push(current);
        }
        current = [idx];
        usedHeight = h;
        prevSection = sec;
      }
    });

    if (current.length > 0) {
      pages.push(current);
    }
    const clean = pages.filter((p) => p.length > 0);
    return clean.length > 0 ? clean : [[]];
  };

  const initialPages = runPass(sectionSpacing);

  // Content-length-aware gentle spacing adaptation:
  // Prevent a tiny orphan overflow (1 trailing block <= 28px tall) without ever shrinking fontSize.
  if (initialPages.length > 1 && sectionSpacing > 8) {
    const lastPage = initialPages[initialPages.length - 1];
    if (lastPage.length === 1) {
      const tailHeight = heights[lastPage[0]] || 0;
      if (tailHeight <= 34) {
        const compactPages = runPass(Math.max(8, sectionSpacing - 4));
        if (compactPages.length < initialPages.length) {
          return { pages: compactPages, effectiveGap: Math.max(8, sectionSpacing - 4) };
        }
      }
    }
  }

  return { pages: initialPages, effectiveGap: sectionSpacing };
}

export default function A4PageRenderer({
  resume,
  activePage = null, // null = render all pages; 1-based number = render only that page
  onPageCountChange,
  thumbnailMode = false,
  id,
}) {
  const settings = useMemo(
    () => ({ ...DEFAULT_DESIGN_SETTINGS, ...(resume?.settings || {}) }),
    [resume?.settings]
  );

  const layout = useMemo(() => buildTemplateLayout({ ...resume, settings }), [resume, settings]);

  const marginPx = Math.round((Number(settings.pageMargin) || 14) * MM_TO_PX);
  const sectionSpacing = Number(settings.sectionSpacing ?? 14);
  const typographyStyle = useMemo(
    () => ({
      fontFamily: settings.fontFamily || DEFAULT_DESIGN_SETTINGS.fontFamily,
      fontSize: `${Number(settings.fontSize) || 10.5}pt`,
      lineHeight: Number(settings.lineSpacing) || 1.45,
      color: settings.textColor || '#334155',
    }),
    [settings]
  );

  const measureRef = useRef(null);
  const [pagination, setPagination] = useState({
    signature: '',
    mainPages: [[...(layout.blocks || layout.mainBlocks || []).map((_, i) => i)]],
    sidebarPages: [[...(layout.sidebarBlocks || []).map((_, i) => i)]],
    effectiveSpacing: sectionSpacing,
  });
  const [fontTick, setFontTick] = useState(0);

  useEffect(() => {
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => setFontTick((t) => t + 1));
    }
  }, [settings.fontFamily]);

  useEffect(() => {
    if (thumbnailMode || !measureRef.current || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => setFontTick((t) => t + 1));
    observer.observe(measureRef.current);
    return () => observer.disconnect();
  }, [thumbnailMode]);

  useLayoutEffect(() => {
    if (thumbnailMode || !measureRef.current) return;

    const root = measureRef.current;
    const maxBodyHeight = Math.max(400, SAFE_A4_PRINT_HEIGHT_PX - marginPx * 2);

    if (layout.layoutMode === 'two-column') {
      const sideHeaderEl = root.querySelector('[data-measure="side-header"]');
      const mainHeaderEl = root.querySelector('[data-measure="main-header"]');
      const sideEls = Array.from(root.querySelectorAll('[data-measure-side-idx]'));
      const mainEls = Array.from(root.querySelectorAll('[data-measure-main-idx]'));

      const sideHeaderH = sideHeaderEl ? sideHeaderEl.offsetHeight + 8 : 0;
      const mainHeaderH = mainHeaderEl ? mainHeaderEl.offsetHeight + 8 : 0;

      const sideHeights = sideEls.map((el) => el.offsetHeight);
      const mainHeights = mainEls.map((el) => el.offsetHeight);

      const sRes = paginateBlocks(layout.sidebarBlocks, sideHeights, sideHeaderH, maxBodyHeight, sectionSpacing);
      const mRes = paginateBlocks(layout.mainBlocks, mainHeights, mainHeaderH, maxBodyHeight, sectionSpacing);
      const effectiveSpacing = Math.min(sRes.effectiveGap, mRes.effectiveGap);
      const sig = JSON.stringify({ sPages: sRes.pages, mPages: mRes.pages, effectiveSpacing });

      setPagination((prev) => {
        if (prev.signature === sig) return prev;
        return {
          signature: sig,
          mainPages: mRes.pages,
          sidebarPages: sRes.pages,
          effectiveSpacing,
        };
      });
    } else {
      const headerEl = root.querySelector('[data-measure="single-header"]');
      const blockEls = Array.from(root.querySelectorAll('[data-measure-block-idx]'));

      const headerH = headerEl ? headerEl.offsetHeight + 8 : 0;
      const heights = blockEls.map((el) => el.offsetHeight);

      const mRes = paginateBlocks(layout.blocks, heights, headerH, maxBodyHeight, sectionSpacing);
      const sig = JSON.stringify({ mPages: mRes.pages, effectiveSpacing: mRes.effectiveGap });

      setPagination((prev) => {
        if (prev.signature === sig) return prev;
        return {
          signature: sig,
          mainPages: mRes.pages,
          sidebarPages: [[]],
          effectiveSpacing: mRes.effectiveGap,
        };
      });
    }
  }, [layout, marginPx, sectionSpacing, typographyStyle, thumbnailMode, fontTick]);

  const totalPages =
    layout.layoutMode === 'two-column'
      ? Math.max(pagination.mainPages.length, pagination.sidebarPages.length, 1)
      : Math.max(pagination.mainPages.length, 1);

  useEffect(() => {
    if (onPageCountChange) {
      onPageCountChange(totalPages);
    }
  }, [totalPages, onPageCountChange]);

  const effectiveGap = pagination.effectiveSpacing ?? sectionSpacing;
  const renderBlockStream = (blocks, indices) => {
    let lastSection = null;
    return indices.map((idx) => {
      const block = blocks[idx];
      if (!block) return null;
      const sec = getSectionPrefix(block.id);
      const addGap = lastSection && lastSection !== sec;
      lastSection = sec;
      return (
        <div key={block.id} style={addGap ? { marginTop: `${effectiveGap}px` } : undefined}>
          {block.node}
        </div>
      );
    });
  };

  if (thumbnailMode) {
    return (
      <div className="a4-sheet bg-white shadow-none" style={{ ...typographyStyle, padding: layout.layoutMode === 'two-column' ? 0 : `${marginPx}px` }}>
        {layout.layoutMode === 'two-column' ? (
          <div
            className="grid h-full"
            style={{
              gridTemplateColumns:
                layout.sidebarPosition === 'right'
                  ? `${100 - layout.sidebarWidthPercent}% ${layout.sidebarWidthPercent}%`
                  : `${layout.sidebarWidthPercent}% ${100 - layout.sidebarWidthPercent}%`,
            }}
          >
            {layout.sidebarPosition === 'right' ? (
              <>
                <div style={{ padding: `${marginPx}px` }}>
                  {layout.mainHeader}
                  {renderBlockStream(layout.mainBlocks, layout.mainBlocks.map((_, i) => i))}
                </div>
                <div style={{ ...layout.sidebarStyle, padding: `${marginPx}px` }}>
                  {layout.sidebarHeader}
                  {renderBlockStream(layout.sidebarBlocks, layout.sidebarBlocks.map((_, i) => i))}
                </div>
              </>
            ) : (
              <>
                <div style={{ ...layout.sidebarStyle, padding: `${marginPx}px` }}>
                  {layout.sidebarHeader}
                  {renderBlockStream(layout.sidebarBlocks, layout.sidebarBlocks.map((_, i) => i))}
                </div>
                <div style={{ padding: `${marginPx}px` }}>
                  {layout.mainHeader}
                  {renderBlockStream(layout.mainBlocks, layout.mainBlocks.map((_, i) => i))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div>
            {layout.header}
            {renderBlockStream(layout.blocks, layout.blocks.map((_, i) => i))}
          </div>
        )}
      </div>
    );
  }

  const pageIndices = Array.from({ length: totalPages }, (_, i) => i);

  return (
    <>
      {/* Hidden offscreen measurer for accurate A4 line & block pagination */}
      <div
        ref={measureRef}
        aria-hidden="true"
        className="no-print"
        style={{
          position: 'fixed',
          left: '-99999px',
          top: 0,
          width: `${A4_WIDTH_PX}px`,
          visibility: 'hidden',
          pointerEvents: 'none',
          ...typographyStyle,
        }}
      >
        {layout.layoutMode === 'two-column' ? (
          <div
            className="grid"
            style={{
              gridTemplateColumns:
                layout.sidebarPosition === 'right'
                  ? `${100 - layout.sidebarWidthPercent}% ${layout.sidebarWidthPercent}%`
                  : `${layout.sidebarWidthPercent}% ${100 - layout.sidebarWidthPercent}%`,
            }}
          >
            <div style={{ padding: `${marginPx}px` }}>
              <div data-measure="side-header">{layout.sidebarHeader}</div>
              {layout.sidebarBlocks.map((b, i) => (
                <div key={b.id} data-measure-side-idx={i}>
                  {b.node}
                </div>
              ))}
            </div>
            <div style={{ padding: `${marginPx}px` }}>
              <div data-measure="main-header">{layout.mainHeader}</div>
              {layout.mainBlocks.map((b, i) => (
                <div key={b.id} data-measure-main-idx={i}>
                  {b.node}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ padding: `${marginPx}px` }}>
            <div data-measure="single-header">{layout.header}</div>
            {layout.blocks.map((b, i) => (
              <div key={b.id} data-measure-block-idx={i}>
                {b.node}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Rendered A4 Sheets */}
      <div id={id} className="resume-sheets flex flex-col items-center gap-6">
        {pageIndices.map((pageIdx) => {
          const isFirst = pageIdx === 0;
          const isHiddenOnScreen = activePage !== null && pageIdx !== activePage - 1;
          const sheetVisibilityClass = isHiddenOnScreen ? 'hidden print:block' : '';

          if (layout.layoutMode === 'two-column') {
            const sideIdx = pagination.sidebarPages[pageIdx] || [];
            const mainIdx = pagination.mainPages[pageIdx] || [];
            const gridCols =
              layout.sidebarPosition === 'right'
                ? `${100 - layout.sidebarWidthPercent}% ${layout.sidebarWidthPercent}%`
                : `${layout.sidebarWidthPercent}% ${100 - layout.sidebarWidthPercent}%`;

            const sidebarPane = (
              <div style={{ ...layout.sidebarStyle, padding: `${marginPx}px` }} className="h-full">
                {isFirst && layout.sidebarHeader}
                {renderBlockStream(layout.sidebarBlocks, sideIdx)}
              </div>
            );

            const mainPane = (
              <div style={{ padding: `${marginPx}px` }} className="h-full bg-white">
                {isFirst && layout.mainHeader}
                {renderBlockStream(layout.mainBlocks, mainIdx)}
              </div>
            );

            return (
              <div
                key={`page-${pageIdx}`}
                data-a4-page={pageIdx + 1}
                className={`a4-sheet shadow-paper rounded-sm border border-slate-200/80 ${sheetVisibilityClass}`}
                style={typographyStyle}
              >
                <div className="grid h-full" style={{ gridTemplateColumns: gridCols }}>
                  {layout.sidebarPosition === 'right' ? (
                    <>
                      {mainPane}
                      {sidebarPane}
                    </>
                  ) : (
                    <>
                      {sidebarPane}
                      {mainPane}
                    </>
                  )}
                </div>
              </div>
            );
          }

          const blockIndices = pagination.mainPages[pageIdx] || [];
          return (
            <div
              key={`page-${pageIdx}`}
              data-a4-page={pageIdx + 1}
              className={`a4-sheet shadow-paper rounded-sm border border-slate-200/80 ${sheetVisibilityClass}`}
              style={{ ...typographyStyle, padding: `${marginPx}px` }}
            >
              {isFirst && layout.header}
              {renderBlockStream(layout.blocks, blockIndices)}
            </div>
          );
        })}
      </div>
    </>
  );
}
