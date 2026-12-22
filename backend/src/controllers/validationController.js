import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import {
  validateAndScoreResume,
  verifyLocationWithGeocoder,
} from '../services/validationService.js';
import { evaluateJobDescriptionMatch } from '../services/jobMatchService.js';

function tryExtractUserId(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, env.jwt.secret);
    return decoded.userId || null;
  } catch {
    return null;
  }
}

export async function validateResumeEndpoint(req, res, next) {
  try {
    const { resume, domAudit, jobDescription = '', targetRole = '' } = req.body || {};
    if (!resume || typeof resume !== 'object') {
      return res.status(400).json({ message: 'Valid resume object is required.' });
    }

    const qualityReport = await validateAndScoreResume(resume, domAudit || null);
    const jobMatch = evaluateJobDescriptionMatch(
      resume,
      jobDescription,
      targetRole || resume.personalInfo?.professionalTitle || ''
    );

    // Persist report in MySQL when editing a saved resume owned by authenticated user
    const userId = tryExtractUserId(req);
    const resumeId = Number(resume.id);
    if (userId && Number.isInteger(resumeId) && resumeId > 0) {
      try {
        const [owned] = await pool.query(
          'SELECT id FROM resumes WHERE id = ? AND user_id = ? LIMIT 1',
          [resumeId, userId]
        );
        if (owned.length > 0) {
          await pool.query(
            `INSERT INTO resume_quality_reports (resume_id, overall_score, approval_state, report_json)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               overall_score = VALUES(overall_score),
               approval_state = VALUES(approval_state),
               report_json = VALUES(report_json),
               analyzed_at = CURRENT_TIMESTAMP`,
            [
              resumeId,
              qualityReport.overallScore,
              qualityReport.approvalState,
              JSON.stringify({ qualityReport, jobMatch }),
            ]
          );
        }
      } catch {
        // Non-fatal if MySQL is disconnected
      }
    }

    return res.json({ qualityReport, jobMatch });
  } catch (err) {
    return next(err);
  }
}

export async function verifyLocationEndpoint(req, res, next) {
  try {
    const { location = '' } = req.body || {};
    const result = await verifyLocationWithGeocoder(location);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}
