import { Router } from 'express';
import * as aiController from '../controllers/aiController.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import {
  aiSummarySchema,
  aiImproveProjectSchema,
  aiTextSchema,
  aiAtsSchema,
} from '../validators/aiValidators.js';

const router = Router();

router.get('/status', aiController.status);
router.post('/summary', validateBody(aiSummarySchema), aiController.generateSummary);
router.post('/improve-project', validateBody(aiImproveProjectSchema), aiController.improveProject);
router.post('/grammar', validateBody(aiTextSchema), aiController.fixGrammar);
router.post('/rewrite-professional', validateBody(aiTextSchema), aiController.rewriteProfessional);
router.post('/ats-analysis', validateBody(aiAtsSchema), aiController.analyzeAts);

export default router;
