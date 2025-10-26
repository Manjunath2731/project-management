import { Request, Response, NextFunction } from 'express';
import Tenant from '../models/Tenant';
import Organization from '../models/Organization';
import { TenantDatabaseManager } from '../services/tenantDatabaseManager';

// Middleware to set tenant context
export const setTenantContext = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    
    // Check if tenantId is provided in headers or query params
    const tenantId = req.headers['x-tenant-id'] || req.query.tenantId;
    
    if (tenantId) {
      // Validate that the tenant exists and user has access
      const tenant = await Tenant.findById(tenantId);
      
      if (!tenant) {
        res.status(404).json({ message: 'Tenant not found' });
        return;
      }
      
      if (!tenant.isActive) {
        res.status(400).json({ message: 'Tenant is not active' });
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
      
      // Set tenant context in request
      (req as any).tenant = tenant;
      (req as any).tenantId = tenantId;
    }
    
    next();
  } catch (error) {
    res.status(500).json({ message: 'Error setting tenant context', error });
  }
};

// Middleware to enforce tenant isolation for write operations
export const enforceTenantIsolation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    
    // For write operations, tenant context is required
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      if (!(req as any).tenant) {
        res.status(400).json({ message: 'Tenant context is required for this operation' });
        return;
      }
    }
    
    next();
  } catch (error) {
    res.status(500).json({ message: 'Error enforcing tenant isolation', error });
  }
};

// Middleware to get tenant-specific database connection
export const getTenantDatabase = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if ((req as any).tenantId) {
      // Get tenant-specific models
      const tenantModels = await TenantDatabaseManager.getTenantModels((req as any).tenantId);
      
      // Attach tenant models to request
      (req as any).tenantModels = tenantModels;
    }
    
    next();
  } catch (error) {
    res.status(500).json({ message: 'Error getting tenant database', error });
  }
};