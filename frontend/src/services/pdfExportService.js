import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import A4PageRenderer from '../components/preview/A4PageRenderer';
import { getResumePdfFilename } from '../utils/resumeHelpers';

const API_BASE_URL = import.meta.env?.VITE_API_URL || '/api';

function collectInlineStylesHtml() {
  const parts = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = Array.from(sheet.cssRules || []);
      parts.push(rules.map((r) => r.cssText).join('\n'));
    } catch {
      if (sheet.href) {
        parts.push(`@import url("${sheet.href}");`);
      }
    }
  }
  return parts.join('\n');
}

function buildCleanExportClone(sourceRoot) {
  const wrapper = document.createElement('div');
  wrapper.style.width = '794px';
  wrapper.style.background = '#ffffff';
  wrapper.style.margin = '0';
  wrapper.style.padding = '0';

  const sheets = sourceRoot.querySelectorAll('.a4-sheet');
  sheets.forEach((sheet, idx) => {
    const clone = sheet.cloneNode(true);
    clone.classList.remove('hidden', 'shadow-paper', 'border', 'border-slate-200/80', 'rounded-sm');
    clone.style.boxShadow = 'none';
    clone.style.border = 'none';
    clone.style.margin = '0';
    clone.style.width = '794px';
    clone.style.height = '1122px';
    clone.style.minHeight = '1122px';
    if (idx < sheets.length - 1) {
      clone.style.pageBreakAfter = 'always';
      clone.style.breakAfter = 'page';
    }
    wrapper.appendChild(clone);
  });

  return wrapper;
}

function extractPdfExpectations(exportClone, resume) {
  const sheets = exportClone.querySelectorAll('.a4-sheet');
  const headingNodes = Array.from(
    exportClone.querySelectorAll('.resume-section-heading, [data-pdf-heading="true"]')
  );
  const expectedSections = [
    ...new Set(
      headingNodes
        .map((el) => {
          const h3 = el.tagName === 'H3' ? el : el.querySelector('h3');
          return (h3 ? h3.textContent : el.textContent).trim();
        })
        .filter(Boolean)
    ),
  ];

  const twoColTemplates = new Set(['two-column-modern', 'creative-professional']);
  const firstEdu = resume?.education?.[0]?.degree?.trim() || resume?.education?.[0]?.institution?.trim() || '';
  const customSkills = (resume?.skills?.customCategories || []).flatMap((c) => c?.items || []);
  const allSkills = [
    ...Object.entries(resume?.skills || {})
      .filter(([k]) => k !== 'customCategories')
      .flatMap(([, list]) => (Array.isArray(list) ? list : [])),
    ...customSkills,
  ].filter(Boolean);
  const firstSkill = allSkills[0] ? String(allSkills[0]).trim() : '';
  const firstProj = resume?.projects?.[0]?.projectName?.trim() || '';

  const expectedLinks = [];
  const p = resume?.personalInfo || {};
  if (p.email?.trim()) expectedLinks.push(`mailto:${p.email.trim()}`);
  for (const field of [p.linkedin, p.github, p.leetcode, p.portfolio]) {
    if (field?.trim()) expectedLinks.push(field.trim());
  }
  (p.additionalFields || []).forEach((f) => {
    if (!f?.hidden && f?.isUrl && f?.value?.trim()) expectedLinks.push(f.value.trim());
  });
  (resume?.projects || []).forEach((pr) => {
    if (pr?.githubLink?.trim()) expectedLinks.push(pr.githubLink.trim());
    if (pr?.liveDemoLink?.trim()) expectedLinks.push(pr.liveDemoLink.trim());
  });
  (resume?.certifications || []).forEach((c) => {
    if (c?.credentialLink?.trim()) expectedLinks.push(c.credentialLink.trim());
  });

  return {
    fullName: p.fullName?.trim() || '',
    email: p.email?.trim() || '',
    educationSnippet: firstEdu,
    skillSnippet: firstSkill,
    projectSnippet: firstProj,
    expectedLinks,
    expectedSections,
    expectedPageCount: Math.max(1, sheets.length),
    isTwoColumn: twoColTemplates.has(resume?.templateSlug),
  };
}

function base64ToBlob(base64, contentType = 'application/pdf') {
  const byteChars = atob(base64);
  const bytes = new Uint8Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i += 1) {
    bytes[i] = byteChars.charCodeAt(i);
  }
  return new Blob([bytes], { type: contentType });
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

async function generateAndVerifyOnBackend(exportClone, resume, filename) {
  const stylesCss = collectInlineStylesHtml();
  const fullHtml = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Lato:wght@400;700&family=Merriweather:wght@400;700&family=Playfair+Display:wght@600;700&family=Source+Sans+3:wght@400;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    ${stylesCss}
    @page { size: A4 portrait; margin: 0; }
    html, body { margin: 0; padding: 0; background: #ffffff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .a4-sheet { width: 210mm !important; height: 296.5mm !important; min-height: 296.5mm !important; overflow: hidden !important; box-shadow: none !important; margin: 0 !important; }
  </style>
</head>
<body>${exportClone.innerHTML}</body>
</html>`;

  const expectations = extractPdfExpectations(exportClone, resume);

  const response = await fetch(`${API_BASE_URL}/pdf/verify-export`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ html: fullHtml, filename, expectations }),
  });

  if (response.status === 422) {
    const errPayload = await response.json().catch(() => ({}));
    const err = new Error(errPayload.message || 'Generated PDF failed quality verification.');
    err.verification = errPayload.verification;
    err.verificationFailed = true;
    throw err;
  }

  if (!response.ok) {
    return null; // server/headless unavailable -> allow client fallback attempt
  }

  const data = await response.json();
  if (!data?.verification?.verified || !data?.pdfBase64) {
    const err = new Error('Generated PDF did not pass post-generation verification.');
    err.verification = data?.verification;
    err.verificationFailed = true;
    throw err;
  }

  const blob = base64ToBlob(data.pdfBase64);
  triggerBlobDownload(blob, filename);

  return {
    method: 'vector',
    filename,
    verification: data.verification,
  };
}

export async function exportResumeToPdf(resume, existingRootEl = null) {
  const filename = getResumePdfFilename(resume);

  let tempHost = null;
  let rootInstance = null;
  let sourceRoot = existingRootEl || document.getElementById('resume-print-root');

  try {
    if (!sourceRoot || sourceRoot.querySelectorAll('.a4-sheet').length === 0) {
      tempHost = document.createElement('div');
      tempHost.style.position = 'fixed';
      tempHost.style.left = '-99999px';
      tempHost.style.top = '0';
      tempHost.style.width = '794px';
      tempHost.style.pointerEvents = 'none';
      document.body.appendChild(tempHost);

      rootInstance = createRoot(tempHost);
      rootInstance.render(createElement(A4PageRenderer, { id: 'temp-pdf-root', resume }));

      await new Promise((resolve) => setTimeout(resolve, 250));
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      sourceRoot = tempHost.querySelector('#temp-pdf-root') || tempHost;
    }

    const exportClone = buildCleanExportClone(sourceRoot);
    const expectations = extractPdfExpectations(exportClone, resume);

    try {
      const verifiedResult = await generateAndVerifyOnBackend(exportClone, resume, filename);
      if (verifiedResult) {
        return verifiedResult;
      }
    } catch (err) {
      if (err.verificationFailed) {
        throw err;
      }
      // Network/503 only falls back to client pdf check
    }

    // Client-side html2pdf.js fallback (verifies generated binary, flags non-selectable raster text honestly)
    const staging = document.createElement('div');
    staging.style.position = 'fixed';
    staging.style.left = '-99999px';
    staging.style.top = '0';
    staging.style.width = '794px';
    staging.appendChild(exportClone);
    document.body.appendChild(staging);

    try {
      const { default: html2pdf } = await import('html2pdf.js');
      const opt = {
        margin: 0,
        filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          letterRendering: true,
          backgroundColor: '#ffffff',
          width: 794,
          windowWidth: 794,
          onclone: (clonedDoc) => {
            // Neutralize Tailwind Preflight's img/svg baseline shift inside html2canvas fallback
            const style = clonedDoc.createElement('style');
            style.textContent = `
              img { display: inline-block !important; vertical-align: middle !important; }
              .resume-contact-row, .resume-contact-item, .resume-project-links, .resume-project-links a,
              .resume-contact-text, .resume-project-link-text { display: inline-flex !important; align-items: center !important; line-height: 1.25 !important; }
              .resume-contact-icon, .resume-project-link-icon { display: inline-flex !important; align-items: center !important; justify-content: center !important; line-height: 0 !important; flex: 0 0 1.05em !important; }
              .resume-contact-icon svg, .resume-project-link-icon svg { display: block !important; width: 100% !important; height: 100% !important; flex-shrink: 0 !important; vertical-align: middle !important; position: relative !important; top: 0.06em !important; }
            `;
            clonedDoc.head.appendChild(style);
          },
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['css'], avoid: '.resume-entry' },
        enableLinks: true,
      };
      const pdfWorker = html2pdf().set(opt).from(exportClone);
      const pdfInstance = await pdfWorker.toPdf().get('pdf');
      const generatedPages = pdfInstance.internal.getNumberOfPages();
      const pdfBlob = pdfInstance.output('blob');

      const fileGenerated = pdfBlob.size > 1000;
      const pageCountMatches = generatedPages === expectations.expectedPageCount;

      const verification = {
        verified: false,
        fileGenerated,
        allSectionsExist: false,
        selectableText: false,
        readingOrderCorrect: false,
        noMissingContent: false,
        noTextOverlaps: false,
        pageCountMatches,
        pdfPageCount: generatedPages,
        expectedPageCount: expectations.expectedPageCount,
        extractedCharCount: 0,
        missingSections: [],
        checks: [
          {
            key: 'textExtraction',
            label: 'Text Extraction',
            status: 'CRITICAL ERROR',
            detail: 'Client fallback rasterized PDF — selectable text extraction unavailable.',
          },
          {
            key: 'missingContent',
            label: 'Missing Content',
            status: 'VERIFICATION UNAVAILABLE',
            detail: 'Content verification requires the vector PDF server engine.',
          },
          {
            key: 'textClipping',
            label: 'Text Clipping',
            status: 'VERIFICATION UNAVAILABLE',
            detail: 'Clipping telemetry was not performed in offline fallback mode.',
          },
          {
            key: 'overlappingElements',
            label: 'Overlapping Elements',
            status: 'VERIFICATION UNAVAILABLE',
            detail: 'Overlap inspection requires vector PDF extraction.',
          },
          {
            key: 'pageBreaks',
            label: 'Page Breaks',
            status: pageCountMatches ? 'PASSED' : 'NEEDS IMPROVEMENT',
            detail: pageCountMatches
              ? `Generated ${generatedPages} page(s) matching preview.`
              : `Expected ${expectations.expectedPageCount} page(s), generated ${generatedPages}.`,
          },
          {
            key: 'hyperlinks',
            label: 'Clickable Hyperlinks',
            status: 'VERIFICATION UNAVAILABLE',
            detail: 'PDF link annotations were not verified in offline raster fallback.',
          },
          {
            key: 'sectionHeadings',
            label: 'Section Heading Extraction',
            status: 'VERIFICATION UNAVAILABLE',
            detail: 'Section heading extraction requires vector PDF server engine.',
          },
          {
            key: 'readingOrder',
            label: 'Reading Order',
            status: 'VERIFICATION UNAVAILABLE',
            detail: 'Reading order check requires selectable PDF text extraction.',
          },
        ],
        errors: [
          'Offline raster fallback used (backend vector PDF engine unreachable) — text, hyperlinks, and layout checks could not be verified.',
        ],
      };

      if (!verification.fileGenerated) {
        const err = new Error('Generated PDF failed binary verification.');
        err.verification = verification;
        throw err;
      }

      triggerBlobDownload(pdfBlob, filename);
      return {
        method: 'client',
        filename,
        verification,
      };
    } finally {
      staging.remove();
    }
  } finally {
    if (rootInstance) {
      rootInstance.unmount();
    }
    if (tempHost) {
      tempHost.remove();
    }
  }
}

export async function printResume() {
  // Wait for web fonts and a committed React paint (A4 pagination) before
  // opening the browser print dialog, so the first page is never blank.
  if (document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 2000)),
    ]);
  }

  for (let i = 0; i < 12; i += 1) {
    const sheets = document.querySelectorAll('.resume-print-portal .a4-sheet');
    if (sheets.length > 0 && Array.from(sheets).every((s) => s.getBoundingClientRect().height > 0)) {
      break;
    }
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }

  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  window.print();
}

export async function exportResumeToDocx(resume) {
  const pdfName = getResumePdfFilename(resume);
  const docxFilename = pdfName.replace(/\.pdf$/i, '.docx');

  const response = await fetch(`${API_BASE_URL}/pdf/verify-docx`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resume, filename: docxFilename }),
  });

  if (response.status === 422) {
    const errPayload = await response.json().catch(() => ({}));
    const err = new Error(errPayload.message || 'DOCX failed extracted text verification.');
    err.verification = errPayload.verification;
    throw err;
  }

  if (!response.ok) {
    throw new Error('Could not generate verified DOCX file.');
  }

  const data = await response.json();
  if (!data?.verification?.verified || !data?.docxBase64) {
    const err = new Error('DOCX failed post-generation text verification.');
    err.verification = data?.verification;
    throw err;
  }

  const blob = base64ToBlob(
    data.docxBase64,
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );
  triggerBlobDownload(blob, docxFilename);
  return {
    filename: docxFilename,
    verification: data.verification,
  };
}
