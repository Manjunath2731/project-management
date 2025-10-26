import { Request, Response } from 'express';
import Task, { ITask } from '../models/Task';
import Project from '../models/Project';
import Organization from '../models/Organization';
import Tenant from '../models/Tenant';
import { TenantDatabaseManager } from '../services/tenantDatabaseManager';

// Create a new task
export const createTask = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { title, description, status, projectId } = req.body;
    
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
          const tenantProject = await tenantModels.Project.findById(projectId);
          if (tenantProject) {
            // Check if user is member of this organization
            const organization = await Organization.findOne({
              _id: org._id,
              'members.user': userId
            });
            
            if (!organization) {
              continue; // User is not member of this organization
            }
            
            const tenantTask = new tenantModels.Task({
              title,
              description,
              status,
              projectId,
              organization: org._id
            });
            
            const savedTask = await tenantTask.save();
            res.status(201).json(savedTask);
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
    res.status(500).json({ message: 'Error creating task', error });
  }
};

// Get all tasks for a project
export const getTasksByProject = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { projectId } = req.params;
    
    // We need to find which tenant this project belongs to
    // First, get all organizations the user belongs to
    const userOrganizations = await Organization.find({
      'members.user': userId
    }).populate('tenant');
    
    // Search in tenant databases for the project and its tasks
    for (const org of userOrganizations) {
      if (org.tenant) {
        try {
          const tenantModels = await TenantDatabaseManager.getTenantModels(org.tenant.toString());
          const tenantProject = await tenantModels.Project.findById(projectId);
          if (tenantProject) {
            // Check if user is member of this organization
            const organization = await Organization.findOne({
              _id: org._id,
              'members.user': userId
            });
            
            if (!organization) {
              continue; // User is not member of this organization
            }
            
            const tasks = await tenantModels.Task.find({ projectId }).sort({ createdAt: -1 });
            res.status(200).json(tasks);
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
    res.status(500).json({ message: 'Error fetching tasks', error });
  }
};

// Update a task
export const updateTask = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { id } = req.params;
    const { title, description, status } = req.body;
    
    // We need to find which tenant this task belongs to
    // First, get all organizations the user belongs to
    const userOrganizations = await Organization.find({
      'members.user': userId
    }).populate('tenant');
    
    // Search in tenant databases for the task
    for (const org of userOrganizations) {
      if (org.tenant) {
        try {
          const tenantModels = await TenantDatabaseManager.getTenantModels(org.tenant.toString());
          const tenantTask = await tenantModels.Task.findById(id);
          if (tenantTask) {
            // Check if user is member of this organization
            const organization = await Organization.findOne({
              _id: org._id,
              'members.user': userId
            });
            
            if (!organization) {
              continue; // User is not member of this organization
            }
            
            const updatedTenantTask = await tenantModels.Task.findByIdAndUpdate(
              id,
              { title, description, status },
              { new: true }
            );
            
            res.status(200).json(updatedTenantTask);
            return;
          }
        } catch (tenantError) {
          // Continue searching in other tenants
          continue;
        }
      }
    }
    
    res.status(404).json({ message: 'Task not found' });
    return;
  } catch (error) {
    res.status(500).json({ message: 'Error updating task', error });
  }
};

// Delete a task
export const deleteTask = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { id } = req.params;
    
    // We need to find which tenant this task belongs to
    // First, get all organizations the user belongs to
    const userOrganizations = await Organization.find({
      'members.user': userId
    }).populate('tenant');
    
    // Search in tenant databases for the task
    for (const org of userOrganizations) {
      if (org.tenant) {
        try {
          const tenantModels = await TenantDatabaseManager.getTenantModels(org.tenant.toString());
          const tenantTask = await tenantModels.Task.findById(id);
          if (tenantTask) {
            // Check if user is member of this organization
            const organization = await Organization.findOne({
              _id: org._id,
              'members.user': userId
            });
            
            if (!organization) {
              continue; // User is not member of this organization
            }
            
            await tenantModels.Task.findByIdAndDelete(id);
            
            res.status(200).json({ message: 'Task deleted successfully' });
            return;
          }
        } catch (tenantError) {
          // Continue searching in other tenants
          continue;
        }
      }
    }
    
    res.status(404).json({ message: 'Task not found' });
    return;
  } catch (error) {
    res.status(500).json({ message: 'Error deleting task', error });
  }
};

// Move task to a different column/status
export const moveTask = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { id } = req.params;
    const { status } = req.body;
    
    // We need to find which tenant this task belongs to
    // First, get all organizations the user belongs to
    const userOrganizations = await Organization.find({
      'members.user': userId
    }).populate('tenant');
    
    // Search in tenant databases for the task
    for (const org of userOrganizations) {
      if (org.tenant) {
        try {
          const tenantModels = await TenantDatabaseManager.getTenantModels(org.tenant.toString());
          const tenantTask = await tenantModels.Task.findById(id);
          if (tenantTask) {
            // Check if user is member of this organization
            const organization = await Organization.findOne({
              _id: org._id,
              'members.user': userId
            });
            
            if (!organization) {
              continue; // User is not member of this organization
            }
            
            const updatedTenantTask = await tenantModels.Task.findByIdAndUpdate(
              id,
              { status },
              { new: true }
            );
            
            res.status(200).json(updatedTenantTask);
            return;
          }
        } catch (tenantError) {
          // Continue searching in other tenants
          continue;
        }
      }
    }
    
    res.status(404).json({ message: 'Task not found' });
    return;
  } catch (error) {
    res.status(500).json({ message: 'Error moving task', error });
  }
};