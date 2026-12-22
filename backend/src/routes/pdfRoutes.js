import { Router } from 'express';
import { generateAndVerifyPdf, generateAndVerifyDocx } from '../controllers/pdfController.js';

const router = Router();

router.post('/verify-export', generateAndVerifyPdf);
router.post('/verify-docx', generateAndVerifyDocx);

export default router;
