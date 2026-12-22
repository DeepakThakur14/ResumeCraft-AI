import { Router } from 'express';
import {
  listResumes,
  getResume,
  createResume,
  updateResume,
  duplicateResume,
  deleteResume,
  exportResumePdf,
} from '../controllers/resumeController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { resumePayloadSchema } from '../validators/resumeValidators.js';

const router = Router();

router.use(requireAuth);

router.get('/', listResumes);
router.post('/export-pdf', exportResumePdf);
router.get('/:id', getResume);
router.post('/', validateBody(resumePayloadSchema), createResume);
router.put('/:id', validateBody(resumePayloadSchema), updateResume);
router.post('/:id/duplicate', duplicateResume);
router.delete('/:id', deleteResume);

export default router;
