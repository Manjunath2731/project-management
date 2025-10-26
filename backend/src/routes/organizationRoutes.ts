import express from 'express';
import {
  createOrganization,
  getUserOrganizations,
  getOrganizationById,
  updateOrganization,
  deleteOrganization,
  addMember,
  removeMember
} from '../controllers/organizationController';

const router = express.Router();

router.post('/', createOrganization);
router.get('/', getUserOrganizations);
router.get('/:id', getOrganizationById);
router.put('/:id', updateOrganization);
router.delete('/:id', deleteOrganization);
router.post('/:id/members', addMember);
router.delete('/:id/members/:memberId', removeMember);

export default router;