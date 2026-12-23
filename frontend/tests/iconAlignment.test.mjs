import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const helpers = fs.readFileSync(new URL('../src/components/templates/shared/TemplateHelpers.jsx', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
const pdf = fs.readFileSync(new URL('../src/services/pdfExportService.js', import.meta.url), 'utf8');
const portal = fs.readFileSync(new URL('../src/components/preview/PrintResumePortal.jsx', import.meta.url), 'utf8');

test('contact row uses inline-flex center alignment contract with em-sized icons', () => {
  assert.match(helpers, /className="resume-contact-item/);
  assert.match(helpers, /display: 'inline-flex',\n\s+alignItems: 'center',\n\s+gap: '6px',/);
  assert.match(helpers, /data-contact-icon="true"[\s\S]*display: 'inline-flex',\n\s+alignItems: 'center',/);
  assert.match(helpers, /width: '1\.05em',\n\s+minWidth: '1\.05em',\n\s+height: '1\.05em',\n\s+flex: '0 0 1\.05em',/);
  assert.match(helpers, /data-contact-text="true"[\s\S]*display: 'inline-flex',\n\s+alignItems: 'center',\n\s+lineHeight: 1\.25,/);
});

test('project links use the same icon box + text alignment contract', () => {
  assert.match(helpers, /resume-project-link-icon/);
  assert.match(helpers, /className="inline-flex items-center gap-2\.5 text-\[0\.86em\] font-medium resume-project-links"/);
  assert.match(helpers, /style=\{\{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '1\.05em', height: '1\.05em', flex: '0 0 1\.05em', lineHeight: 0 \}\}/);
  assert.match(helpers, /className="resume-project-link-text"/);
});

test('global resume CSS normalizes SVG rendering and optical ink alignment', () => {
  assert.match(css, /\.resume-contact-item \{[\s\S]*display: inline-flex;[\s\S]*align-items: center;/);
  assert.match(css, /\.resume-contact-icon \{[\s\S]*width: 1\.05em;[\s\S]*height: 1\.05em;/);
  assert.match(css, /\.resume-contact-icon svg,\n\.resume-project-link-icon svg \{[\s\S]*display: block;[\s\S]*width: 100%;[\s\S]*height: 100%;[\s\S]*top: 0\.06em;/);
  assert.match(css, /\.resume-contact-text,\n\.resume-project-link-text \{[\s\S]*display: inline-flex;[\s\S]*align-items: center;/);
  assert.match(css, /\.resume-project-links,[\s\S]*display: inline-flex;[\s\S]*align-items: center;/);
});

test('browser print isolates a dedicated resume portal and waits for render', () => {
  assert.match(portal, /createPortal\(/);
  assert.match(portal, /document\.body/);
  assert.match(css, /\.resume-print-portal \{[\s\S]*position: fixed;[\s\S]*left: -99999px;/);
  assert.match(css, /@media print \{[\s\S]*#root,\n\s+\.no-print \{\n\s+display: none !important;[\s\S]*\.resume-print-portal \{[\s\S]*position: static !important;[\s\S]*width: 210mm !important;/);
  assert.match(pdf, /export async function printResume\(\)/);
  assert.match(pdf, /\.resume-print-portal \.a4-sheet/);
  assert.match(pdf, /document\.fonts\?\.ready/);
  assert.match(pdf, /window\.print\(\)/);
});

test('pdf export fallback preserves icon alignment contract', () => {
  assert.doesNotMatch(pdf, /top:\s*3px\s*!important/);
  assert.match(pdf, /resume-project-link-icon svg/);
  assert.match(pdf, /top: 0\.06em !important/);
  assert.match(pdf, /align-items: center !important/);
});
