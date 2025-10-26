import express from 'express';
import {
  summarizeProjectTasks,
  answerTaskQuestion
} from '../controllers/aiController';

const router = express.Router();

router.get('/summarize/:projectId', summarizeProjectTasks);
router.post('/answer/:taskId', answerTaskQuestion);

export default router;