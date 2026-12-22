import { renderAndVerifyA4Pdf } from '../services/pdfService.js';
import {
  generateResumeDocxBuffer,
  verifyGeneratedDocxBuffer,
} from '../services/docxService.js';

export async function generateAndVerifyPdf(req, res, next) {
  try {
    const { html, filename, expectations } = req.body || {};
    if (!html || typeof html !== 'string' || html.length > 5_000_000) {
      return res.status(400).json({ message: 'Valid HTML payload is required' });
    }

    const safeFilename = String(filename || 'Resume.pdf')
      .replace(/[^a-zA-Z0-9_.-]/g, '_')
      .slice(0, 120);

    const { pdfBuffer, verification } = await renderAndVerifyA4Pdf(html, expectations || {}, true);

    if (!verification?.verified) {
      return res.status(422).json({
        message: verification?.errors?.[0] || 'Generated PDF failed post-generation quality verification.',
        verification,
      });
    }

    return res.json({
      filename: safeFilename,
      pdfBase64: pdfBuffer.toString('base64'),
      verification,
    });
  } catch (err) {
    if (err.statusCode === 503) {
      return res.status(503).json({ message: err.message });
    }
    return next(err);
  }
}

export async function generateAndVerifyDocx(req, res, next) {
  try {
    const { resume, filename } = req.body || {};
    if (!resume || typeof resume !== 'object') {
      return res.status(400).json({ message: 'Valid resume object is required' });
    }

    const safeFilename = String(filename || 'Resume.docx')
      .replace(/[^a-zA-Z0-9_.-]/g, '_')
      .slice(0, 120);

    const docxBuffer = await generateResumeDocxBuffer(resume);
    const verification = await verifyGeneratedDocxBuffer(docxBuffer, resume);

    if (!verification?.verified) {
      return res.status(422).json({
        message: verification?.errors?.[0] || 'Generated DOCX failed text extraction verification.',
        verification,
      });
    }

    return res.json({
      filename: safeFilename,
      docxBase64: docxBuffer.toString('base64'),
      verification,
    });
  } catch (err) {
    return next(err);
  }
}
