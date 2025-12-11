import { Router } from 'express';
import { 
  register, 
  login, 
  getProfile,
  registerValidation,
  loginValidation 
} from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validation';

const router = Router();

router.post('/register', validate(registerValidation), register);
router.post('/login', validate(loginValidation), login);
router.get('/profile', authenticate, getProfile);

export default router;
