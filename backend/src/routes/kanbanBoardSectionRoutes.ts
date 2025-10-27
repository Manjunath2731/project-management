import express from 'express';
import { 
  createKanbanBoardSection,
  getKanbanBoardSections,
  updateKanbanBoardSection,
  deleteKanbanBoardSection
} from '../controllers/kanbanBoardSectionController';
import { authenticateToken } from '../middleware/authMiddleware';

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Create a new Kanban board section
router.post('/', createKanbanBoardSection);

// Get all Kanban board sections for an organization
router.get('/organization/:organizationId', getKanbanBoardSections);

// Update a Kanban board section
router.put('/:id', updateKanbanBoardSection);

// Delete a Kanban board section
router.delete('/:id', deleteKanbanBoardSection);

export default router;