import * as resumeService from '../services/resumeService.js';
import { renderHtmlToA4PdfBuffer } from '../services/pdfService.js';

function parsePositiveId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function listResumes(req, res, next) {
  try {
    const resumes = await resumeService.listUserResumes(req.user.id);
    return res.json({ resumes });
  } catch (err) {
    return next(err);
  }
}

export async function getResume(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid resume ID' });

    const resume = await resumeService.getResumeById(id, req.user.id);
    if (!resume) return res.status(404).json({ message: 'Resume not found' });

    return res.json({ resume });
  } catch (err) {
    return next(err);
  }
}

export async function createResume(req, res, next) {
  try {
    const resume = await resumeService.createResume(req.user.id, req.body);
    return res.status(201).json({ resume });
  } catch (err) {
    return next(err);
  }
}

export async function updateResume(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid resume ID' });

    const resume = await resumeService.updateResume(id, req.user.id, req.body);
    if (!resume) return res.status(404).json({ message: 'Resume not found' });

    return res.json({ resume });
  } catch (err) {
    return next(err);
  }
}

export async function duplicateResume(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid resume ID' });

    const resume = await resumeService.duplicateResume(id, req.user.id);
    if (!resume) return res.status(404).json({ message: 'Resume not found' });

    return res.status(201).json({ resume });
  } catch (err) {
    return next(err);
  }
}

export async function deleteResume(req, res, next) {
  try {
    const id = parsePositiveId(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid resume ID' });

    const deleted = await resumeService.deleteResume(id, req.user.id);
    if (!deleted) return res.status(404).json({ message: 'Resume not found' });

    return res.json({ message: 'Resume deleted successfully' });
  } catch (err) {
    return next(err);
  }
}

export async function exportResumePdf(req, res, next) {
  try {
    const { html, filename } = req.body || {};
    if (!html || typeof html !== 'string' || html.length > 5_000_000) {
      return res.status(400).json({ message: 'Valid HTML payload is required' });
    }

    const safeFilename = String(filename || 'Resume.pdf')
      .replace(/[^a-zA-Z0-9_.-]/g, '_')
      .slice(0, 120);

    const pdfBuffer = await renderHtmlToA4PdfBuffer(html);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    return res.send(pdfBuffer);
  } catch (err) {
    if (err.statusCode === 503) {
      return res.status(503).json({ message: err.message });
    }
    return next(err);
  }
}
