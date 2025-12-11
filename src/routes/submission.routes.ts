import { Router } from 'express';
import {
  submitCode,
  getSubmissions,
  getSubmissionById,
  getSubmissionCode,
  submitCodeValidation,
} from '../controllers/submission.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

router.post('/', authenticate, validate(submitCodeValidation), submitCode);
router.get('/', authenticate, getSubmissions);
router.get('/:id', authenticate, getSubmissionById);
router.get('/:id/code', authenticate, getSubmissionCode);

export default router;
