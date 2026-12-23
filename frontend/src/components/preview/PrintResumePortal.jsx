import { createPortal } from 'react-dom';
import A4PageRenderer from './A4PageRenderer';

/**
 * Dedicated print-only resume tree mounted directly under <body>.
 * Kept offscreen (not display:none) while editing so A4 pagination measures
 * real dimensions, then promoted to the sole visible content by @media print.
 * This avoids the editor's responsive hidden panels, h-screen overflow clipping,
 * zoom transforms, and scroll containers leaking into print output.
 */
export default function PrintResumePortal({ resume }) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="resume-print-portal" aria-hidden="true">
      <A4PageRenderer resume={resume} />
    </div>,
    document.body
  );
}
