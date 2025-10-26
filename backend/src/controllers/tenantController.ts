import { Request, Response } from 'express';
import Tenant, { ITenant } from '../models/Tenant';
import Organization from '../models/Organization';
import { TenantService } from '../services/tenantService';

// Create a new tenant with isolated database
export const createTenant = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { name, slug, organizationId, databaseConnectionString } = req.body;
    
    // Check if user is admin of the organization
    const organization = await Organization.findOne({
      _id: organizationId,
      'members.user': userId,
      'members.role': 'admin'
    });
    
    if (!organization) {
      res.status(403).json({ message: 'Access denied. Admin rights required.' });
      return;
    }
    
    // Check if tenant with this slug already exists
    const existingTenant = await Tenant.findOne({ slug });
    if (existingTenant) {
      res.status(400).json({ message: 'Tenant with this slug already exists' });
      return;
    }
    
    // Provision the tenant with isolated database
    const tenant = await TenantService.provisionTenant({
      name,
      slug,
      organizationId,
      databaseConnectionString: databaseConnectionString || process.env.MONGODB_URI || 'mongodb://localhost:27017/'
    });
    
    res.status(201).json(tenant);
  } catch (error) {
    res.status(500).json({ message: 'Error creating tenant', error });
  }
};

// Get all tenants for an organization
export const getTenantsByOrganization = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { organizationId } = req.params;
    
    // Check if user is member of the organization
    const organization = await Organization.findOne({
      _id: organizationId,
      'members.user': userId
    });
    
    if (!organization) {
      res.status(403).json({ message: 'Access denied. You are not a member of this organization.' });
      return;
    }
    
    const tenants = await Tenant.find({ organization: organizationId });
    res.status(200).json(tenants);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching tenants', error });
  }
};

// Get tenant by ID
export const getTenantById = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { id } = req.params;
    
    const tenant = await Tenant.findById(id).populate('organization');
    
    if (!tenant) {
      res.status(404).json({ message: 'Tenant not found' });
      return;
    }
    
    // Check if user is member of the tenant's organization
    const organization = await Organization.findOne({
      _id: tenant.organization,
      'members.user': userId
    });
    
    if (!organization) {
      res.status(403).json({ message: 'Access denied. You are not a member of this tenant\'s organization.' });
      return;
    }
    
    res.status(200).json(tenant);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching tenant', error });
  }
};

// Update tenant
export const updateTenant = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { id } = req.params;
    const { name, isActive } = req.body;
    
    const tenant = await Tenant.findById(id).populate('organization');
    
    if (!tenant) {
      res.status(404).json({ message: 'Tenant not found' });
      return;
    }
    
    // Check if user is admin of the tenant's organization
    const organization = await Organization.findOne({
      _id: tenant.organization,
      'members.user': userId,
      'members.role': 'admin'
    });
    
    if (!organization) {
      res.status(403).json({ message: 'Access denied. Admin rights required.' });
      return;
    }
    
    const updatedTenant = await Tenant.findByIdAndUpdate(
      id,
      { name, isActive },
      { new: true }
    );
    
    res.status(200).json(updatedTenant);
  } catch (error) {
    res.status(500).json({ message: 'Error updating tenant', error });
  }
};

// Delete tenant
export const deleteTenant = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { id } = req.params;
    
    const tenant = await Tenant.findById(id).populate('organization');
    
    if (!tenant) {
      res.status(404).json({ message: 'Tenant not found' });
      return;
    }
    
    // Check if user is admin of the tenant's organization
    const organization = await Organization.findOne({
      _id: tenant.organization,
      'members.user': userId,
      'members.role': 'admin'
    });
    
    if (!organization) {
      res.status(403).json({ message: 'Access denied. Admin rights required.' });
      return;
    }
    
    await TenantService.hardDeleteTenant(id);
    res.status(200).json({ message: 'Tenant deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting tenant', error });
  }
};

// Get tenant data from isolated database
export const getTenantIsolatedData = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { id } = req.params;
    
    const tenant = await Tenant.findById(id);
    
    if (!tenant) {
      res.status(404).json({ message: 'Tenant not found' });
      return;
    }
    
    // Check if user is member of the tenant's organization
    const organization = await Organization.findOne({
      _id: tenant.organization,
      'members.user': userId
    });
    
    if (!organization) {
      res.status(403).json({ message: 'Access denied. You are not a member of this tenant\'s organization.' });
      return;
    }
    
    const tenantData = await TenantService.getTenantIsolatedData(id);
    res.status(200).json(tenantData);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching tenant data', error });
  }
};