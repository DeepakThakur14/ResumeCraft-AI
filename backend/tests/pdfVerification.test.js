import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

let server;
let baseUrl;

test.before(async () => {
  const app = createApp();
  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
    server.on('error', reject);
  });
});

test.after(async () => {
  if (server && server.listening) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('POST /api/pdf/verify-export generates multi-page vector PDF and passes all 7 pdfjs checks', async () => {
  const html = `<!doctype html><html><head><style>
    @page { size: A4 portrait; margin: 0; }
    body { margin: 0; font-family: Arial, sans-serif; }
    .a4-sheet { width: 210mm; height: 296.5mm; padding: 14mm; box-sizing: border-box; page-break-after: always; }
    .a4-sheet:last-child { page-break-after: auto; }
  </style></head><body>
    <div class="a4-sheet">
      <h1>Rahul Sharma</h1>
      <p>rahul.sharma@example.com</p>
      <h3>Professional Summary</h3>
      <p>Full Stack Software Engineer specializing in React, Node.js, and MySQL.</p>
      <h3>Education</h3>
      <p>B.Tech in Computer Science — IIIT Allahabad</p>
    </div>
    <div class="a4-sheet">
      <h3>Projects</h3>
      <p>ResumeCraft AI — Built with React, Express, and MySQL.</p>
    </div>
  </body></html>`;

  const resp = await fetch(`${baseUrl}/api/pdf/verify-export`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      html,
      filename: 'Rahul_Sharma_Resume.pdf',
      expectations: {
        fullName: 'Rahul Sharma',
        email: 'rahul.sharma@example.com',
        educationSnippet: 'B.Tech in Computer Science',
        skillSnippet: 'React',
        projectSnippet: 'ResumeCraft AI',
        expectedSections: ['Professional Summary', 'Education', 'Projects'],
        expectedPageCount: 2,
        isTwoColumn: false,
      },
    }),
  });

  assert.equal(resp.status, 200);
  const data = await resp.json();
  assert.equal(data.verification.verified, true);
  assert.equal(data.verification.fileGenerated, true);
  assert.equal(data.verification.namePresent, true);
  assert.equal(data.verification.contactPresent, true);
  assert.equal(data.verification.educationPresent, true);
  assert.equal(data.verification.skillsPresent, true);
  assert.equal(data.verification.projectsPresent, true);
  assert.equal(data.verification.selectableText, true);
  assert.equal(data.verification.allSectionsExist, true);
  assert.equal(data.verification.readingOrderCorrect, true);
  assert.equal(data.verification.noMissingContent, true);
  assert.equal(data.verification.noTextOverlaps, true);
  assert.equal(data.verification.pageCountMatches, true);
  assert.equal(data.verification.pdfPageCount, 2);
  assert.ok(Buffer.from(data.pdfBase64, 'base64').subarray(0, 5).toString('utf8') === '%PDF-');
});

test('POST /api/pdf/verify-docx generates DOCX and extracts verified text via mammoth', async () => {
  const resp = await fetch(`${baseUrl}/api/pdf/verify-docx`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filename: 'Rahul_Sharma_Resume.docx',
      resume: {
        personalInfo: {
          fullName: 'Rahul Sharma',
          professionalTitle: 'Software Engineer',
          email: 'rahul.sharma@example.com',
        },
        education: [{ degree: 'B.Tech in Computer Science', institution: 'IIIT Allahabad' }],
        skills: { programmingLanguages: ['JavaScript', 'SQL'] },
        projects: [{ projectName: 'ResumeCraft AI', projectDescription: 'Built full stack app.' }],
      },
    }),
  });
  assert.equal(resp.status, 200);
  const data = await resp.json();
  assert.equal(data.verification.verified, true);
  assert.equal(data.verification.namePresent, true);
  assert.equal(data.verification.educationPresent, true);
  assert.equal(data.verification.skillsPresent, true);
  assert.equal(data.verification.projectsPresent, true);
});

test('POST /api/pdf/verify-export rejects with 422 when expected section is missing from PDF', async () => {
  const html = `<!doctype html><html><head><style>
    @page { size: A4 portrait; margin: 0; }
    .a4-sheet { width: 210mm; height: 296.5mm; padding: 14mm; box-sizing: border-box; }
  </style></head><body>
    <div class="a4-sheet">
      <h1>Rahul Sharma</h1>
      <h3>Education</h3>
      <p>B.Tech in Computer Science</p>
    </div>
  </body></html>`;

  const resp = await fetch(`${baseUrl}/api/pdf/verify-export`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      html,
      filename: 'Broken.pdf',
      expectations: {
        fullName: 'Rahul Sharma',
        expectedSections: ['Education', 'Nonexistent Section'],
        expectedPageCount: 1,
        isTwoColumn: false,
      },
    }),
  });

  assert.equal(resp.status, 422);
  const data = await resp.json();
  assert.equal(data.verification.verified, false);
  assert.equal(data.verification.allSectionsExist, false);
  assert.ok(data.verification.missingSections.includes('Nonexistent Section'));
});

test('POST /api/pdf/verify-export returns explicit 8-check statuses & verifies clickable hyperlinks', async () => {
  const html = `<!doctype html><html><head><style>
    @page { size: A4 portrait; margin: 0; }
    body { margin: 0; font-family: Arial, sans-serif; }
    .a4-sheet { width: 210mm; height: 296.5mm; padding: 14mm; box-sizing: border-box; }
  </style></head><body>
    <div class="a4-sheet">
      <h1>Rahul Sharma</h1>
      <p>
        <a href="mailto:rahul.sharma@example.com">rahul.sharma@example.com</a> |
        <a href="https://github.com/rahulsharma-dev">github.com/rahulsharma-dev</a>
      </p>
      <h3>Education</h3>
      <p>B.Tech in CSE, XYZ University | 2022–2026</p>
      <h3>Projects</h3>
      <p>CampusTrack <a href="https://github.com/rahulsharma-dev/campustrack">[GitHub]</a></p>
      <h3>Technical Skills</h3>
      <p>JavaScript, Node.js, MySQL</p>
    </div>
  </body></html>`;

  const resp = await fetch(`${baseUrl}/api/pdf/verify-export`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      html,
      filename: 'ATS_Standard.pdf',
      expectations: {
        fullName: 'Rahul Sharma',
        email: 'rahul.sharma@example.com',
        educationSnippet: 'B.Tech in CSE',
        skillSnippet: 'JavaScript',
        projectSnippet: 'CampusTrack',
        expectedLinks: [
          'mailto:rahul.sharma@example.com',
          'https://github.com/rahulsharma-dev',
          'https://github.com/rahulsharma-dev/campustrack',
        ],
        expectedSections: ['Education', 'Projects', 'Technical Skills'],
        expectedPageCount: 1,
        isTwoColumn: false,
      },
    }),
  });

  assert.equal(resp.status, 200);
  const data = await resp.json();
  assert.equal(data.verification.verified, true);
  assert.equal(data.verification.hyperlinksPresent, true);
  assert.equal(data.verification.missingLinks.length, 0);
  assert.ok(Array.isArray(data.verification.checks) && data.verification.checks.length === 8);
  for (const chk of data.verification.checks) {
    assert.equal(chk.status, 'PASSED', `Check ${chk.key} failed: ${chk.detail}`);
  }
});
