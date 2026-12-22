import { Router } from 'express';
import {
  validateResumeEndpoint,
  verifyLocationEndpoint,
} from '../controllers/validationController.js';

const router = Router();

router.post('/resume', validateResumeEndpoint);
router.post('/location', verifyLocationEndpoint);

export default router;
