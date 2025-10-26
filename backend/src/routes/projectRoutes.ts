import express from 'express';
import {
  createProject,
  getProjectsByOrganization,
  getProjectById,
  updateProject,
  deleteProject
} from '../controllers/projectController';

const router = express.Router();

router.post('/', createProject);
router.get('/organization/:organizationId', getProjectsByOrganization);
router.get('/:id', getProjectById);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);

export default router;