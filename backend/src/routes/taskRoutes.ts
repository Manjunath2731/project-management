import express from 'express';
import {
  createTask,
  getTasksByProject,
  updateTask,
  deleteTask,
  moveTask
} from '../controllers/taskController';

const router = express.Router({ mergeParams: true });

router.post('/', createTask);
router.get('/project/:projectId', getTasksByProject);
router.put('/:id', updateTask);
router.delete('/:id', deleteTask);
router.patch('/:id/move', moveTask);

export default router;