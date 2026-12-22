import { useRef, useState, useEffect } from 'react';
import A4PageRenderer from './A4PageRenderer';

export default function TemplatePreviewThumbnail({ resume, maxHeightClass = 'h-72' }) {
  const containerRef = useRef(null);
  const [scale, setScale] = useState(0.32);

  useEffect(() => {
    const updateScale = () => {
      if (!containerRef.current) return;
      const width = containerRef.current.clientWidth;
      if (width > 0) {
        setScale(width / 794);
      }
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${maxHeightClass} overflow-hidden bg-slate-100 rounded-xl border border-slate-200/80 select-none`}
    >
      <div
        className="origin-top-left pointer-events-none"
        style={{
          width: '794px',
          transform: `scale(${scale})`,
        }}
      >
        <A4PageRenderer resume={resume} thumbnailMode />
      </div>
    </div>
  );
}
