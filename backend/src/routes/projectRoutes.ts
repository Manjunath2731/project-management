import express from 'express';
import {
  createProject,
  getProjectsByOrganization,
  getProjectById,
  updateProject,
  deleteProject,
  assignProjectManager
} from '../controllers/projectController';

const router = express.Router();

router.post('/', createProject);
router.get('/organization/:organizationId', getProjectsByOrganization);
router.get('/:id', getProjectById);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);
router.put('/:id/assign-manager', assignProjectManager);

export default router;