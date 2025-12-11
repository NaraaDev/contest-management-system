import { Router } from 'express';
import {
  createContest,
  getContests,
  getContestById,
  registerForContest,
  getLeaderboard,
  createContestValidation,
} from '../controllers/contest.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  validate(createContestValidation),
  createContest
);

router.get('/', authenticate, getContests);
router.get('/:id', authenticate, getContestById);
router.post('/:id/register', authenticate, registerForContest);
router.get('/:id/leaderboard', authenticate, getLeaderboard);

export default router;
