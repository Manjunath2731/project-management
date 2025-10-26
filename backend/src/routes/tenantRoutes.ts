import { Router } from 'express';
import {
  createTenant,
  getTenantsByOrganization,
  getTenantById,
  updateTenant,
  deleteTenant,
  getTenantIsolatedData
} from '../controllers/tenantController';

const router = Router();

// Create a new tenant
router.post('/', createTenant);

// Get all tenants for an organization
router.get('/organization/:organizationId', getTenantsByOrganization);

// Get tenant by ID
router.get('/:id', getTenantById);

// Get tenant data from isolated database
router.get('/:id/data', getTenantIsolatedData);

// Update tenant
router.put('/:id', updateTenant);

// Delete tenant
router.delete('/:id', deleteTenant);

export default router;