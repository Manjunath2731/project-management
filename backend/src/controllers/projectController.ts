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
    
    // Check if user has permission to create projects (systemAdmin or projectManager)
    const member = organization.members.find(
      (m: any) => m.user.toString() === userId
    );
    
    const allowedRoles = ['systemAdmin', 'projectManager'];
    if (!member || !allowedRoles.includes(member.role)) {
      res.status(403).json({ 
        message: 'Access denied. Only System Admins and Project Managers can create projects.' 
      });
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
        organization: organizationId,
        projectManager: member.role === 'projectManager' ? userId : undefined // Auto-assign if creator is PM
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
            
            // Check if user has permission to update projects (systemAdmin or projectManager of this project)
            const member = organization.members.find(
              (m: any) => m.user.toString() === userId
            );
            
            if (!member) {
              res.status(403).json({ 
                message: 'Access denied. You are not a member of this organization.' 
              });
              return;
            }
            
            const allowedRoles = ['systemAdmin'];
            let canUpdate = member && allowedRoles.includes(member.role);
            
            // Project managers can update their own projects
            if (member && member.role === 'projectManager' && tenantProject.projectManager?.toString() === userId) {
              canUpdate = true;
            }
            
            if (!canUpdate) {
              res.status(403).json({ 
                message: 'Access denied. Only System Admins and assigned Project Managers can update projects.' 
              });
              return;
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
            
            // Check if user has permission to delete projects (systemAdmin)
            const member = organization.members.find(
              (m: any) => m.user.toString() === userId
            );
            
            if (!member) {
              res.status(403).json({ 
                message: 'Access denied. You are not a member of this organization.' 
              });
              return;
            }
            
            const allowedRoles = ['systemAdmin'];
            if (!member || !allowedRoles.includes(member.role)) {
              res.status(403).json({ 
                message: 'Access denied. Only System Admins can delete projects.' 
              });
              return;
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

// Assign project manager to project
export const assignProjectManager = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { id } = req.params;
    const { projectManagerId } = req.body;
    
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
            
            // Check if user has permission to assign project managers (systemAdmin)
            const member = organization.members.find(
              (m: any) => m.user.toString() === userId
            );
            
            if (!member) {
              res.status(403).json({ 
                message: 'Access denied. You are not a member of this organization.' 
              });
              return;
            }
            
            const allowedRoles = ['systemAdmin'];
            if (!member || !allowedRoles.includes(member.role)) {
              res.status(403).json({ 
                message: 'Access denied. Only System Admins can assign project managers.' 
              });
              return;
            }
            
            // Verify that the assigned user is a member of the organization
            const isMember = organization.members.some(
              (m: any) => m.user.toString() === projectManagerId
            );
            
            if (!isMember) {
              res.status(400).json({ 
                message: 'Assigned user is not a member of this organization.' 
              });
              return;
            }
            
            // Verify that the assigned user has project manager or system admin role
            const assignedMember = organization.members.find(
              (m: any) => m.user.toString() === projectManagerId
            );
            
            if (!assignedMember || !['systemAdmin', 'projectManager'].includes(assignedMember.role)) {
              res.status(400).json({ 
                message: 'Assigned user must have Project Manager or System Admin role.' 
              });
              return;
            }
            
            const updatedTenantProject = await tenantModels.Project.findByIdAndUpdate(
              id,
              { projectManager: projectManagerId },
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
    res.status(500).json({ message: 'Error assigning project manager', error });
  }
};