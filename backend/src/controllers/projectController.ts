import { Request, Response } from 'express';
import Project, { IProject } from '../models/Project';
import Task from '../models/Task';
import Organization from '../models/Organization';
import Tenant from '../models/Tenant';
import { TenantDatabaseManager } from '../services/tenantDatabaseManager';

// Create a new project
export const createProject = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { name, description, organizationId } = req.body;
    
    // Check if user is member of the organization
    const organization = await Organization.findOne({
      _id: organizationId,
      'members.user': userId
    }).populate('tenant');
    
    if (!organization) {
      res.status(403).json({ message: 'Access denied. You are not a member of this organization.' });
      return;
    }
    
    // Organizations must have a tenant
    if (!organization.tenant) {
      res.status(400).json({ message: 'Organization does not have a tenant. Please contact administrator.' });
      return;
    }
    
    // Create project in tenant database
    try {
      // Get tenant-specific models
      const tenantModels = await TenantDatabaseManager.getTenantModels(organization.tenant.toString());
      
      const tenantProject = new tenantModels.Project({
        name,
        description,
        organization: organizationId
      });
      
      const savedProject = await tenantProject.save();
      res.status(201).json(savedProject);
      return;
    } catch (tenantError) {
      console.error('Error using tenant database:', tenantError);
      res.status(500).json({ message: 'Error creating project in tenant database', error: tenantError });
      return;
    }
  } catch (error) {
    res.status(500).json({ message: 'Error creating project', error });
  }
};

// Get all projects for an organization
export const getProjectsByOrganization = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { organizationId } = req.params;
    
    // Check if user is member of the organization
    const organization = await Organization.findOne({
      _id: organizationId,
      'members.user': userId
    }).populate('tenant');
    
    if (!organization) {
      res.status(403).json({ message: 'Access denied. You are not a member of this organization.' });
      return;
    }
    
    // Organizations must have a tenant
    if (!organization.tenant) {
      res.status(200).json([]); // Return empty array if no tenant
      return;
    }
    
    // Get projects from tenant database
    try {
      // Get tenant-specific models
      const tenantModels = await TenantDatabaseManager.getTenantModels(organization.tenant.toString());
      
      const projects = await tenantModels.Project.find({ organization: organizationId }).sort({ createdDate: -1 });
      res.status(200).json(projects);
      return;
    } catch (tenantError) {
      console.error('Error using tenant database:', tenantError);
      res.status(200).json([]); // Return empty array on error
      return;
    }
  } catch (error) {
    res.status(500).json({ message: 'Error fetching projects', error });
  }
};

// Get a project by ID
export const getProjectById = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { id } = req.params;
    
    // We need to find which tenant this project belongs to
    // First, get all organizations the user belongs to
    const userOrganizations = await Organization.find({
      'members.user': userId
    }).populate('tenant');
    
    // Search in tenant databases for the project
    for (const org of userOrganizations) {
      if (org.tenant) {
        try {
          const tenantModels = await TenantDatabaseManager.getTenantModels(org.tenant.toString());
          const tenantProject = await tenantModels.Project.findById(id);
          if (tenantProject) {
            res.status(200).json(tenantProject);
            return;
          }
        } catch (tenantError) {
          // Continue searching in other tenants
          continue;
        }
      }
    }
    
    res.status(404).json({ message: 'Project not found' });
    return;
  } catch (error) {
    res.status(500).json({ message: 'Error fetching project', error });
  }
};

// Update a project
export const updateProject = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { id } = req.params;
    const { name, description } = req.body;
    
    // We need to find which tenant this project belongs to
    // First, get all organizations the user belongs to
    const userOrganizations = await Organization.find({
      'members.user': userId
    }).populate('tenant');
    
    // Search in tenant databases for the project
    for (const org of userOrganizations) {
      if (org.tenant) {
        try {
          const tenantModels = await TenantDatabaseManager.getTenantModels(org.tenant.toString());
          const tenantProject = await tenantModels.Project.findById(id);
          if (tenantProject) {
            // Check if user is member of this organization
            const organization = await Organization.findOne({
              _id: org._id,
              'members.user': userId
            });
            
            if (!organization) {
              continue; // User is not member of this organization
            }
            
            const updatedTenantProject = await tenantModels.Project.findByIdAndUpdate(
              id,
              { name, description },
              { new: true }
            );
            
            res.status(200).json(updatedTenantProject);
            return;
          }
        } catch (tenantError) {
          // Continue searching in other tenants
          continue;
        }
      }
    }
    
    res.status(404).json({ message: 'Project not found' });
    return;
  } catch (error) {
    res.status(500).json({ message: 'Error updating project', error });
  }
};

// Delete a project
export const deleteProject = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { id } = req.params;
    
    // We need to find which tenant this project belongs to
    // First, get all organizations the user belongs to
    const userOrganizations = await Organization.find({
      'members.user': userId
    }).populate('tenant');
    
    // Search in tenant databases for the project
    for (const org of userOrganizations) {
      if (org.tenant) {
        try {
          const tenantModels = await TenantDatabaseManager.getTenantModels(org.tenant.toString());
          const tenantProject = await tenantModels.Project.findById(id);
          if (tenantProject) {
            // Check if user is member of this organization
            const organization = await Organization.findOne({
              _id: org._id,
              'members.user': userId
            });
            
            if (!organization) {
              continue; // User is not member of this organization
            }
            
            // First delete all tasks associated with the project
            await tenantModels.Task.deleteMany({ projectId: id });
            
            // Then delete the project
            await tenantModels.Project.findByIdAndDelete(id);
            
            res.status(200).json({ message: 'Project deleted successfully' });
            return;
          }
        } catch (tenantError) {
          // Continue searching in other tenants
          continue;
        }
      }
    }
    
    res.status(404).json({ message: 'Project not found' });
    return;
  } catch (error) {
    res.status(500).json({ message: 'Error deleting project', error });
  }
};