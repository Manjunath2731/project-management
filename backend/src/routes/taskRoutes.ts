import express from 'express';
import {
  createTask,
  getTasksByProject,
  updateTask,
  deleteTask,
  moveTask,
  assignTask
} from '../controllers/taskController';

const router = express.Router({ mergeParams: true });

router.post('/', createTask);
router.get('/project/:projectId', getTasksByProject);
router.put('/:id', updateTask);
router.delete('/:id', deleteTask);
router.patch('/:id/move', moveTask);
router.put('/:id/assign', assignTask);

export default router;