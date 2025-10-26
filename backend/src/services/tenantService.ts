import mongoose from 'mongoose';
import Tenant from '../models/Tenant';
import Organization from '../models/Organization';
// Removed Project and Task imports as they shouldn't be used in main database
import { TenantDatabaseManager } from './tenantDatabaseManager';

export class TenantService {
  // Get all data for a specific tenant (from tenant database, not main database)
  static async getTenantData(tenantId: string) {
    try {
      const tenant = await Tenant.findById(tenantId);
      if (!tenant) {
        throw new Error('Tenant not found');
      }

      // Get all organizations for this tenant from main database
      const organizations = await Organization.find({ tenant: tenantId });
      
      // Get projects and tasks from tenant-specific database
      const tenantModels = await TenantDatabaseManager.getTenantModels(tenantId);
      const projects = await tenantModels.Project.find({});
      const tasks = await tenantModels.Task.find({});

      return {
        tenant,
        organizations,
        projects,
        tasks
      };
    } catch (error) {
      throw new Error(`Error fetching tenant data: ${error}`);
    }
  }

  // Create indexes for tenant-based queries (only for main database entities)
  static async createTenantIndexes() {
    try {
      // Create indexes for faster tenant-based queries (only for main database)
      await Organization.collection.createIndex({ tenant: 1 });
      
      // Note: Projects and Tasks should not have indexes in main database
      // They exist only in tenant databases
      
      console.log('Main database tenant indexes created successfully');
    } catch (error) {
      console.error('Error creating tenant indexes:', error);
    }
  }

  // Soft delete tenant (mark as inactive)
  static async softDeleteTenant(tenantId: string) {
    try {
      const tenant = await Tenant.findByIdAndUpdate(
        tenantId,
        { isActive: false },
        { new: true }
      );
      
      if (!tenant) {
        throw new Error('Tenant not found');
      }
      
      return tenant;
    } catch (error) {
      throw new Error(`Error soft deleting tenant: ${error}`);
    }
  }

  // Hard delete tenant and all associated data
  static async hardDeleteTenant(tenantId: string) {
    try {
      const tenant = await Tenant.findById(tenantId);
      if (!tenant) {
        throw new Error('Tenant not found');
      }

      // Get all organizations for this tenant from main database
      const organizations = await Organization.find({ tenant: tenantId });
      const organizationIds = organizations.map(org => org._id);

      // Delete all organizations for this tenant from main database
      await Organization.deleteMany({ tenant: tenantId });

      // Delete tenant database
      await TenantDatabaseManager.deleteTenantDatabase(tenant);

      // Finally delete the tenant
      await Tenant.findByIdAndDelete(tenantId);
      
      return { message: 'Tenant and all associated data deleted successfully' };
    } catch (error) {
      throw new Error(`Error hard deleting tenant: ${error}`);
    }
  }

  // Provision a new tenant with isolated database
  static async provisionTenant(tenantData: {
    name: string;
    slug: string;
    organizationId: string;
    databaseConnectionString: string;
  }) {
    try {
      // Generate a unique database name for this tenant
      const databaseName = `tenant_${tenantData.slug}_${Date.now()}`;
      
      // Create the tenant record
      const tenant = new Tenant({
        name: tenantData.name,
        slug: tenantData.slug,
        organization: tenantData.organizationId,
        databaseName,
        databaseConnectionString: tenantData.databaseConnectionString,
        isActive: true
      });

      // Save the tenant
      const savedTenant = await tenant.save();

      // Provision the tenant database
      await TenantDatabaseManager.provisionTenantDatabase(savedTenant);

      return savedTenant;
    } catch (error) {
      throw new Error(`Error provisioning tenant: ${error}`);
    }
  }

  // Get tenant-specific data from isolated database
  static async getTenantIsolatedData(tenantId: string) {
    try {
      const tenant = await Tenant.findById(tenantId);
      if (!tenant) {
        throw new Error('Tenant not found');
      }

      if (!tenant.isActive) {
        throw new Error('Tenant is not active');
      }

      // Get tenant-specific models
      const tenantModels = await TenantDatabaseManager.getTenantModels(tenantId);

      // Fetch data from tenant's isolated database
      const organizations = await tenantModels.Organization.find({});
      const projects = await tenantModels.Project.find({});
      const tasks = await tenantModels.Task.find({});

      return {
        tenant,
        organizations,
        projects,
        tasks
      };
    } catch (error) {
      throw new Error(`Error fetching tenant isolated data: ${error}`);
    }
  }
}