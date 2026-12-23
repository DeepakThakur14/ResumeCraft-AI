import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const helpers = fs.readFileSync(new URL('../src/components/templates/shared/TemplateHelpers.jsx', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
const pdf = fs.readFileSync(new URL('../src/services/pdfExportService.js', import.meta.url), 'utf8');

test('contact row uses inline-flex center alignment contract', () => {
  assert.match(helpers, /className="resume-contact-item/);
  assert.match(helpers, /display: 'inline-flex',\n\s+alignItems: 'center',\n\s+gap: '6px',/);
  assert.match(helpers, /data-contact-icon="true"[\s\S]*display: 'inline-flex',\n\s+alignItems: 'center',/);
  assert.match(helpers, /lineHeight: 0,/);
  assert.match(helpers, /data-contact-text="true"[\s\S]*display: 'inline-block',\n\s+lineHeight: 1.25,/);
});

test('project links use icon box + text alignment contract', () => {
  assert.match(helpers, /resume-project-link-icon/);
  assert.match(helpers, /className="inline-flex items-center gap-2.5 text-\[0\.86em\] font-medium resume-project-links"/);
  assert.match(helpers, /style=\{\{ display: 'block', width: '0\.95em', height: '0\.95em', flexShrink: 0 \}\}/);
});

test('global resume CSS normalizes icon/text baselines', () => {
  assert.match(css, /\.resume-contact-item \{[\s\S]*display: inline-flex;[\s\S]*align-items: center;/);
  assert.match(css, /\.resume-contact-icon \{[\s\S]*display: inline-flex;[\s\S]*line-height: 0;/);
  assert.match(css, /\.resume-contact-icon svg \{[\s\S]*display: block;[\s\S]*vertical-align: middle;/);
  assert.match(css, /\.resume-project-links,[\s\S]*display: inline-flex;[\s\S]*align-items: center;/);
});

test('pdf export fallback does not use top-offset hack for icons', () => {
  assert.doesNotMatch(pdf, /top:\s*3px\s*!important/);
  assert.match(pdf, /resume-project-link-icon svg/);
  assert.match(pdf, /align-items: center !important/);
});
