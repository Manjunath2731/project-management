import express from 'express';
import {
  summarizeProjectTasks,
  answerTaskQuestion
} from '../controllers/aiController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = express.Router();

// Apply authentication middleware to all AI routes
router.use(authenticateToken);

router.get('/summarize/:projectId', summarizeProjectTasks);
router.post('/answer/:taskId', answerTaskQuestion);

export default router;