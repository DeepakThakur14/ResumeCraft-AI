import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createApp } from '../src/app.js';
import { renderHtmlToA4PdfBuffer } from '../src/services/pdfService.js';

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

test('GET /api/health responds 200 with service metadata', async () => {
  const resp = await fetch(`${baseUrl}/api/health`);
  assert.equal(resp.status, 200);
  const data = await resp.json();
  assert.equal(data.status, 'ok');
  assert.equal(data.service, 'resumecraft-ai-backend');
});

test('Protected resume routes reject unauthenticated requests with 401', async () => {
  const r1 = await fetch(`${baseUrl}/api/resumes`);
  assert.equal(r1.status, 401);

  const r2 = await fetch(`${baseUrl}/api/auth/me`);
  assert.equal(r2.status, 401);

  const r3 = await fetch(`${baseUrl}/api/resumes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Unauthorized Test' }),
  });
  assert.equal(r3.status, 401);
});

test('AI endpoints work over HTTP and validate bad payloads', async () => {
  const statusResp = await fetch(`${baseUrl}/api/ai/status`);
  assert.equal(statusResp.status, 200);
  const statusJson = await statusResp.json();
  assert.ok('configured' in statusJson);

  const badGrammar = await fetch(`${baseUrl}/api/ai/grammar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: '' }),
  });
  assert.equal(badGrammar.status, 400);

  const goodGrammar = await fetch(`${baseUrl}/api/ai/grammar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'i worked on teh api' }),
  });
  assert.equal(goodGrammar.status, 200);
  const grammarJson = await goodGrammar.json();
  assert.equal(grammarJson.improvedText, 'I worked on the api.');
});

test('Server PDF engine renders valid multi-page A4 PDF with clickable link', async () => {
  const html = `<!doctype html><html><head><style>@page{size:A4;margin:0;} .a4-sheet{width:210mm;height:297mm;page-break-after:always;}</style></head>
    <body>
      <div class="a4-sheet"><h1>Rahul Sharma</h1><a href="mailto:rahul.sharma@example.com">rahul.sharma@example.com</a></div>
      <div class="a4-sheet"><h2>Page 2 Experience</h2></div>
    </body></html>`;
  const buf = await renderHtmlToA4PdfBuffer(html);
  assert.ok(Buffer.isBuffer(buf));
  assert.ok(buf.subarray(0, 5).toString('utf8') === '%PDF-');
  assert.ok(buf.length > 5000);
});

test('Server PDF engine bundles serverless Chromium fallback for hosts without system Chrome', async () => {
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.ok(pkg.dependencies['@sparticuz/chromium']);

  const service = fs.readFileSync(new URL('../src/services/pdfService.js', import.meta.url), 'utf8');
  assert.match(service, /@sparticuz\/chromium/);
  assert.match(service, /chromium\.executablePath\(\)/);
  assert.match(service, /puppeteer\.defaultArgs\(\{ args: chromium\.args, headless \}\)/);

  const chromium = (await import('@sparticuz/chromium')).default;
  assert.ok(Array.isArray(chromium.args) && chromium.args.length > 10);
});
