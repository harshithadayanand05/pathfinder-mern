import { Router } from 'express';
import { listDomains, getDomain, listQuestions } from '../controllers/careerController.js';

const router = Router();

router.get('/domains', listDomains);
router.get('/domains/:key', getDomain);
router.get('/assessment/questions', listQuestions);

export default router;