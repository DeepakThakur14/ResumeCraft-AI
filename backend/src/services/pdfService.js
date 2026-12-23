import fs from 'fs';
import puppeteer from 'puppeteer-core';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { env } from '../config/env.js';

function resolveLocalBrowserExecutable() {
  const candidates = [
    env.pdfBrowserPath,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);

  return candidates.find((p) => {
    try {
      return fs.existsSync(p);
    } catch {
      return false;
    }
  });
}

/**
 * Production hosts such as Render do not ship a system Chrome/Chromium binary.
 * Fall back to the bundled @sparticuz/chromium (self-contained Linux headless
 * shell + fonts) so the server always produces a vector PDF with selectable
 * text and clickable link annotations instead of forcing the client into a
 * raster-only html2canvas fallback.
 */
async function resolveBrowserLaunchOptions() {
  const localExecutablePath = resolveLocalBrowserExecutable();
  if (localExecutablePath) {
    return {
      executablePath: localExecutablePath,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    };
  }

  if (process.platform === 'linux') {
    try {
      const { default: chromium } = await import('@sparticuz/chromium');
      const headless = 'shell';
      return {
        executablePath: await chromium.executablePath(),
        headless,
        args: puppeteer.defaultArgs({ args: chromium.args, headless }),
      };
    } catch {
      // Fall through to explicit 503 below.
    }
  }

  const err = new Error('No headless browser available for server PDF export');
  err.statusCode = 503;
  throw err;
}

function sanitizeHtml(html) {
  return String(html || '').replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
}

async function inspectPuppeteerDom(page) {
  return page.evaluate(() => {
    const sheets = Array.from(document.querySelectorAll('.a4-sheet'));
    const overlaps = [];
    const clippedPages = [];
    const horizontalClippedPages = [];
    const blankPages = [];

    sheets.forEach((sheet, idx) => {
      const sheetRect = sheet.getBoundingClientRect();
      const textLen = (sheet.textContent || '').replace(/\s+/g, '').length;
      if (idx > 0 && textLen < 15) {
        blankPages.push(idx + 1);
      }

      if (sheet.scrollHeight > sheet.clientHeight + 8) {
        clippedPages.push(idx + 1);
      }
      if (sheet.scrollWidth > sheet.clientWidth + 8) {
        horizontalClippedPages.push(idx + 1);
      }
      const entries = Array.from(sheet.querySelectorAll('.resume-entry'));
      for (let i = 0; i < entries.length; i += 1) {
        const a = entries[i].getBoundingClientRect();
        if (a.height === 0 || a.width === 0) continue;
        if (a.bottom > sheetRect.bottom + 8) {
          clippedPages.push(idx + 1);
        }
        if (a.right > sheetRect.right + 8) {
          horizontalClippedPages.push(idx + 1);
        }
        for (let j = i + 1; j < entries.length; j += 1) {
          const b = entries[j].getBoundingClientRect();
          if (b.height === 0 || b.width === 0) continue;
          const horiz = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const vert = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (
            horiz > 4 &&
            vert > 4 &&
            !entries[i].contains(entries[j]) &&
            !entries[j].contains(entries[i])
          ) {
            overlaps.push(`Page ${idx + 1}: overlapping content blocks`);
          }
        }
      }
    });

    return {
      domPageCount: sheets.length,
      domOverlaps: [...new Set(overlaps)],
      domClippedPages: [...new Set([...clippedPages, ...horizontalClippedPages])],
      domBlankPages: [...new Set(blankPages)],
    };
  });
}

/**
 * Parses the actual generated PDF bytes using pdfjs-dist and verifies:
 * - Valid %PDF header & non-empty file
 * - Exact page count
 * - Selectable text presence
 * - Expected resume sections & full name present (no missing content)
 * - Monotonic reading order of headings in single-column flow
 * - No overlapping text collisions inside PDF coordinates
 */
export async function verifyGeneratedPdfBuffer(pdfBuffer, expectations = {}, domAudit = null) {
  const fileGenerated =
    Buffer.isBuffer(pdfBuffer) &&
    pdfBuffer.length > 1000 &&
    pdfBuffer.subarray(0, 5).toString('utf8') === '%PDF-';

  if (!fileGenerated) {
    return {
      verified: false,
      fileGenerated: false,
      allSectionsExist: false,
      selectableText: false,
      readingOrderCorrect: false,
      noMissingContent: false,
      noTextOverlaps: false,
      pageCountMatches: false,
      pdfPageCount: 0,
      expectedPageCount: expectations.expectedPageCount || 1,
      extractedCharCount: 0,
      missingSections: expectations.expectedSections || [],
      errors: ['Generated file is not a valid PDF document.'],
    };
  }

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(pdfBuffer),
    verbosity: 0,
  });
  const pdfDoc = await loadingTask.promise;
  const pdfPageCount = pdfDoc.numPages;

  const allTextParts = [];
  const extractedLinkUrls = new Set();
  const emptyPdfPages = [];
  let totalItems = 0;
  let pdfCoordOverlapDetected = false;

  for (let p = 1; p <= pdfPageCount; p += 1) {
    const page = await pdfDoc.getPage(p);
    const [textContent, annotations] = await Promise.all([
      page.getTextContent(),
      page.getAnnotations().catch(() => []),
    ]);
    const items = (textContent.items || []).filter((item) => item.str && item.str.trim());
    totalItems += items.length;
    const pageText = items.map((i) => i.str).join(' ');
    allTextParts.push(pageText);
    if (p > 1 && pageText.replace(/\s+/g, '').length < 15) {
      emptyPdfPages.push(p);
    }

    for (const ann of annotations || []) {
      const rawUri = ann?.url || ann?.unsafeUrl || '';
      if (rawUri) {
        extractedLinkUrls.add(String(rawUri).trim().toLowerCase().replace(/\/$/, ''));
      }
    }

    const byLine = new Map();
    for (const item of items) {
      const x = Math.round(item.transform?.[4] || 0);
      const y = Math.round(item.transform?.[5] || 0);
      const w = Math.round(item.width || 0);
      const bucketKey = Math.round(y / 3);
      if (!byLine.has(bucketKey)) byLine.set(bucketKey, []);
      const row = byLine.get(bucketKey);
      for (const prev of row) {
        const xOverlap = Math.min(prev.x + prev.w, x + w) - Math.max(prev.x, x);
        if (xOverlap > 6 && prev.text !== item.str.trim() && Math.abs(prev.y - y) <= 2) {
          pdfCoordOverlapDetected = true;
        }
      }
      row.push({ x, y, w, text: item.str.trim() });
    }
  }

  const normalizedExtracted = allTextParts.join(' ').replace(/\s+/g, ' ').trim();
  const extractedLower = normalizedExtracted.toLowerCase();
  const selectableText = totalItems > 0 && normalizedExtracted.length >= 15;

  const expectedSections = Array.isArray(expectations.expectedSections)
    ? expectations.expectedSections.filter(Boolean)
    : [];

  const missingSections = [];
  const sectionPositions = [];
  let cursor = 0;

  for (const secTitle of expectedSections) {
    const target = String(secTitle).trim().toLowerCase();
    const firstPos = extractedLower.indexOf(target);
    if (firstPos === -1) {
      missingSections.push(secTitle);
    } else {
      const sequentialPos = extractedLower.indexOf(target, cursor);
      if (sequentialPos !== -1) {
        sectionPositions.push({ title: secTitle, pos: sequentialPos });
        cursor = sequentialPos + target.length;
      } else {
        sectionPositions.push({ title: secTitle, pos: firstPos });
      }
    }
  }

  const expectedName = String(expectations.fullName || '').trim();
  const namePresent = !expectedName || extractedLower.includes(expectedName.toLowerCase());

  const expectedEmail = String(expectations.email || '').trim().toLowerCase();
  const contactPresent = !expectedEmail || extractedLower.includes(expectedEmail);

  const expectedEducation = String(expectations.educationSnippet || '').trim().toLowerCase();
  const educationPresent = !expectedEducation || extractedLower.includes(expectedEducation);

  const expectedSkill = String(expectations.skillSnippet || '').trim().toLowerCase();
  const skillsPresent = !expectedSkill || extractedLower.includes(expectedSkill);

  const expectedProject = String(expectations.projectSnippet || '').trim().toLowerCase();
  const projectsPresent = !expectedProject || extractedLower.includes(expectedProject);

  const allSectionsExist =
    missingSections.length === 0 &&
    namePresent &&
    contactPresent &&
    educationPresent &&
    skillsPresent &&
    projectsPresent;

  let readingOrderCorrect = true;
  if (!expectations.isTwoColumn && sectionPositions.length > 1) {
    for (let i = 1; i < sectionPositions.length; i += 1) {
      if (sectionPositions[i].pos < sectionPositions[i - 1].pos) {
        readingOrderCorrect = false;
        break;
      }
    }
  }

  const expectedPageCount = Number(expectations.expectedPageCount || 0);
  const blankPages = [
    ...new Set([...(domAudit?.domBlankPages || []), ...emptyPdfPages]),
  ];
  const pageCountMatches = expectedPageCount > 0 ? pdfPageCount === expectedPageCount : pdfPageCount >= 1;
  const pageBreaksValid = pageCountMatches && blankPages.length === 0;

  const domInspected = Boolean(domAudit);
  const noDomOverlaps = !domAudit || (domAudit.domOverlaps || []).length === 0;
  const noDomClipping = !domAudit || (domAudit.domClippedPages || []).length === 0;
  const noTextOverlaps = noDomOverlaps && !pdfCoordOverlapDetected;
  const noMissingContent = allSectionsExist && noDomClipping;

  const expectedLinks = Array.isArray(expectations.expectedLinks)
    ? expectations.expectedLinks
        .map((u) => String(u || '').trim().toLowerCase().replace(/\/$/, ''))
        .filter(Boolean)
    : null;
  let missingLinks = [];
  let hyperlinksStatus = 'VERIFICATION UNAVAILABLE';
  let hyperlinksDetail = 'No link expectations supplied for annotation check.';
  let hyperlinksPresent = extractedLinkUrls.size > 0;

  if (expectedLinks && expectedLinks.length > 0) {
    missingLinks = expectedLinks.filter((targetUrl) => {
      for (const foundUrl of extractedLinkUrls) {
        if (foundUrl === targetUrl || foundUrl.includes(targetUrl) || targetUrl.includes(foundUrl)) {
          return false;
        }
      }
      return true;
    });
    if (missingLinks.length === 0) {
      hyperlinksStatus = 'PASSED';
      hyperlinksDetail = `${extractedLinkUrls.size} clickable PDF hyperlink annotation(s) verified.`;
      hyperlinksPresent = true;
    } else {
      hyperlinksStatus = 'NEEDS IMPROVEMENT';
      hyperlinksDetail = `${missingLinks.length} expected URL(s) missing clickable PDF link annotations.`;
      hyperlinksPresent = false;
    }
  } else if (expectedLinks && expectedLinks.length === 0) {
    hyperlinksStatus = extractedLinkUrls.size > 0 ? 'PASSED' : 'NOT APPLICABLE';
    hyperlinksDetail =
      extractedLinkUrls.size > 0
        ? `${extractedLinkUrls.size} clickable link(s) detected.`
        : 'No profile or project URLs configured.';
  } else if (extractedLinkUrls.size > 0) {
    hyperlinksStatus = 'PASSED';
    hyperlinksDetail = `${extractedLinkUrls.size} clickable PDF link annotation(s) extracted.`;
  }

  const checks = [
    {
      key: 'textExtraction',
      label: 'Text Extraction',
      status: selectableText ? 'PASSED' : 'CRITICAL ERROR',
      detail: selectableText
        ? `Extracted ${normalizedExtracted.length} selectable characters.`
        : 'No selectable text extracted from PDF.',
    },
    {
      key: 'missingContent',
      label: 'Missing Content',
      status: noMissingContent ? 'PASSED' : 'CRITICAL ERROR',
      detail: noMissingContent
        ? 'Candidate name, contact, education, skills, and projects present.'
        : 'Expected resume content missing or clipped from output.',
    },
    {
      key: 'textClipping',
      label: 'Text Clipping',
      status: !domInspected
        ? 'VERIFICATION UNAVAILABLE'
        : noDomClipping
        ? 'PASSED'
        : 'CRITICAL ERROR',
      detail: !domInspected
        ? 'DOM layout telemetry unavailable for clipping inspection.'
        : noDomClipping
        ? 'No horizontal or vertical overflow clipping detected.'
        : `Clipped content on page(s): ${domAudit.domClippedPages.join(', ')}.`,
    },
    {
      key: 'overlappingElements',
      label: 'Overlapping Elements',
      status: noTextOverlaps ? 'PASSED' : 'CRITICAL ERROR',
      detail: noTextOverlaps
        ? 'Zero PDF coordinate or DOM bounding-box overlaps detected.'
        : 'Overlapping text or content blocks detected.',
    },
    {
      key: 'pageBreaks',
      label: 'Page Breaks',
      status: pageBreaksValid
        ? 'PASSED'
        : !pageCountMatches
        ? 'CRITICAL ERROR'
        : 'NEEDS IMPROVEMENT',
      detail: pageBreaksValid
        ? `Clean page count (${pdfPageCount}) with zero blank trailing pages.`
        : blankPages.length > 0
        ? `Unexpected blank/near-empty page(s): ${blankPages.join(', ')}.`
        : `Expected ${expectedPageCount} page(s), generated ${pdfPageCount}.`,
    },
    {
      key: 'hyperlinks',
      label: 'Clickable Hyperlinks',
      status: hyperlinksStatus,
      detail: hyperlinksDetail,
    },
    {
      key: 'sectionHeadings',
      label: 'Section Heading Extraction',
      status: missingSections.length === 0 ? 'PASSED' : 'CRITICAL ERROR',
      detail:
        missingSections.length === 0
          ? `All ${sectionPositions.length || 0} section heading(s) extracted cleanly.`
          : `Missing section(s): ${missingSections.join(', ')}.`,
    },
    {
      key: 'readingOrder',
      label: 'Reading Order',
      status: readingOrderCorrect ? 'PASSED' : 'CRITICAL ERROR',
      detail: readingOrderCorrect
        ? 'Monotonic section reading order verified.'
        : 'Extracted PDF section reading order does not match visual layout.',
    },
  ];

  const errors = [];
  if (!selectableText) errors.push('PDF does not contain selectable text.');
  if (!namePresent) errors.push(`Full name "${expectedName}" is missing from PDF text.`);
  if (!contactPresent) errors.push(`Contact email "${expectedEmail}" is missing from PDF text.`);
  if (!educationPresent) errors.push(`Education detail "${expectations.educationSnippet}" is missing from PDF text.`);
  if (!skillsPresent) errors.push(`Skill "${expectations.skillSnippet}" is missing from PDF text.`);
  if (!projectsPresent) errors.push(`Project "${expectations.projectSnippet}" is missing from PDF text.`);
  if (missingSections.length > 0) errors.push(`Missing section(s) in PDF: ${missingSections.join(', ')}`);
  if (!readingOrderCorrect) errors.push('Section reading order in extracted PDF text does not match layout.');
  if (!noTextOverlaps) errors.push('Overlapping text detected in generated PDF.');
  if (!noDomClipping) errors.push(`Clipped content detected on page(s): ${domAudit.domClippedPages.join(', ')}`);
  if (!pageCountMatches) errors.push(`Expected ${expectedPageCount} page(s), but PDF has ${pdfPageCount}.`);
  if (blankPages.length > 0) errors.push(`Unnecessary blank page(s) detected: ${blankPages.join(', ')}.`);
  if (missingLinks.length > 0) errors.push(`Unclickable or missing PDF link(s): ${missingLinks.join(', ')}.`);

  const verified =
    fileGenerated &&
    allSectionsExist &&
    selectableText &&
    readingOrderCorrect &&
    noMissingContent &&
    noTextOverlaps &&
    pageCountMatches;

  return {
    verified,
    fileGenerated,
    namePresent,
    contactPresent,
    educationPresent,
    skillsPresent,
    projectsPresent,
    allSectionsExist,
    selectableText,
    readingOrderCorrect,
    noMissingContent,
    noTextOverlaps,
    pageCountMatches,
    hyperlinksPresent,
    extractedLinkCount: extractedLinkUrls.size,
    missingLinks,
    blankPages,
    checks,
    pdfPageCount,
    expectedPageCount: expectedPageCount || pdfPageCount,
    extractedCharCount: normalizedExtracted.length,
    missingSections,
    errors,
  };
}

export async function renderHtmlToA4PdfBuffer(html) {
  const { pdfBuffer } = await renderAndVerifyA4Pdf(html, null, false);
  return pdfBuffer;
}

export async function renderAndVerifyA4Pdf(html, expectations = null, runVerification = true) {
  const launchOptions = await resolveBrowserLaunchOptions();

  let browser;
  try {
    browser = await puppeteer.launch(launchOptions);
    const sanitizedHtml = sanitizeHtml(html);
    const page = await browser.newPage();
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      const url = req.url();
      if (
        url.startsWith('data:') ||
        url.startsWith('about:') ||
        url.startsWith('https://fonts.googleapis.com') ||
        url.startsWith('https://fonts.gstatic.com')
      ) {
        req.continue();
      } else {
        req.abort();
      }
    });
    await page.setContent(sanitizedHtml, { waitUntil: 'load', timeout: 30000 });
    await Promise.race([
      page.evaluateHandle('document.fonts.ready'),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);

    const domAudit = await inspectPuppeteerDom(page);
    const rawPdf = await page.pdf({
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' },
    });
    const pdfBuffer = Buffer.from(rawPdf);

    if (!runVerification) {
      return { pdfBuffer, verification: null };
    }

    const verification = await verifyGeneratedPdfBuffer(pdfBuffer, expectations || {}, domAudit);
    return { pdfBuffer, verification };
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
  }
}
