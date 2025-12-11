import { Router } from 'express';
import {
  createProblem,
  getProblems,
  getProblemById,
  addProblemToContest,
  createTestCase,
  createProblemValidation,
} from '../controllers/problem.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  validate(createProblemValidation),
  createProblem
);

router.get('/', authenticate, getProblems);
router.get('/:id', authenticate, getProblemById);

router.post(
  '/add-to-contest',
  authenticate,
  authorize('ADMIN'),
  addProblemToContest
);

router.post(
  '/test-cases',
  authenticate,
  authorize('ADMIN'),
  createTestCase
);

export default router;
