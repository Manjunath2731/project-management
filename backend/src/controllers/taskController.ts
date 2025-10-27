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
    const { title, description, status, projectId, assigneeId, priority, dueDate } = req.body;
    
    console.log('\n========== CREATE TASK REQUEST ==========');
    console.log('User ID:', userId);
    console.log('Request Body:', JSON.stringify({ title, description, status, projectId, assigneeId, priority, dueDate }, null, 2));
    
    // We need to find which tenant this project belongs to
    // First, get all organizations the user belongs to
    const userOrganizations = await Organization.find({
      'members.user': userId
    }).populate('tenant');
    
    console.log(`Found ${userOrganizations.length} organizations for user`);
    userOrganizations.forEach((org, index) => {
      console.log(`  Organization ${index + 1}:`, {
        id: org._id,
        name: org.name,
        hasTenant: !!org.tenant
      });
    });
    
    // Search in tenant databases for the project
    for (const org of userOrganizations) {
      if (org.tenant) {
        console.log(`\n--- Searching in tenant: ${org.tenant} for organization: ${org.name} ---`);
        try {
          const tenantModels = await TenantDatabaseManager.getTenantModels(org.tenant.toString());
          console.log('Successfully got tenant models');
          
          const tenantProject = await tenantModels.Project.findById(projectId);
          console.log('Project search result:', tenantProject ? `Found: ${tenantProject.name} (${tenantProject._id})` : 'Not found in this tenant');
          
          if (tenantProject) {
            console.log('\n*** PROJECT FOUND - Proceeding with permission checks ***');
            
            // Check if user is member of this organization
            const organization = await Organization.findOne({
              _id: org._id,
              'members.user': userId
            });
            
            if (!organization) {
              console.log('⚠️ User is not a member of this organization - skipping');
              continue; // User is not member of this organization
            }
            
            console.log('✓ User confirmed as organization member');
            
            // Check if user has permission to create tasks (systemAdmin, projectManager, or assigned PM)
            const member = organization.members.find(
              (m: any) => m.user.toString() === userId
            );
            
            if (!member) {
              console.log('❌ Member record not found in organization');
              res.status(403).json({ 
                message: 'Access denied. You are not a member of this organization.' 
              });
              return;
            }
            
            console.log('Member details:', {
              userId: member.user,
              role: member.role,
              joinedAt: member.joinedAt
            });
            
            const allowedRoles = ['systemAdmin', 'projectManager'];
            let canCreate = allowedRoles.includes(member.role);
            console.log(`Permission check - Role-based: ${canCreate} (Role: ${member.role})`);
            
            // Project managers can create tasks for their projects
            if (member.role === 'projectManager' && tenantProject.projectManager?.toString() === userId) {
              canCreate = true;
              console.log('✓ Additional permission granted: User is the project manager');
            }
            
            console.log(`Final permission decision: ${canCreate ? 'ALLOWED' : 'DENIED'}`);
            
            if (!canCreate) {
              console.log('❌ Access denied - insufficient permissions');
              res.status(403).json({ 
                message: 'Access denied. Only System Admins and assigned Project Managers can create tasks.' 
              });
              return;
            }
            
            // If assignee is specified, verify they are a member of the organization
            if (assigneeId) {
              console.log(`\nValidating assignee: ${assigneeId}`);
              const isMember = organization.members.some(
                (m: any) => m.user.toString() === assigneeId
              );
              
              console.log(`Assignee membership check: ${isMember ? 'VALID' : 'INVALID'}`);
              
              if (!isMember) {
                console.log('❌ Assignee is not a member of the organization');
                res.status(400).json({ 
                  message: 'Assigned user is not a member of this organization.' 
                });
                return;
              }
              console.log('✓ Assignee validated');
            }
            
            console.log('\n--- Creating task document ---');
            const taskData = {
              title,
              description,
              status,
              projectId,
              organization: org._id,
              assignee: assigneeId,
              createdBy: userId,
              priority: priority || 'medium',
              dueDate: dueDate || undefined
            };
            console.log('Task data:', JSON.stringify(taskData, null, 2));
            
            const tenantTask = new tenantModels.Task(taskData);
            
            console.log('Saving task to tenant database...');
            const savedTask = await tenantTask.save();
            console.log('✓ Task saved successfully!');
            console.log('Saved task details:', {
              id: savedTask._id,
              title: savedTask.title,
              status: savedTask.status,
              projectId: savedTask.projectId,
              createdAt: savedTask.createdAt
            });
            console.log('========== CREATE TASK SUCCESS ==========\n');
            
            res.status(201).json(savedTask);
            return;
          }
        } catch (tenantError) {
          console.error(`❌ Error in tenant ${org.tenant}:`, tenantError);
          // Continue searching in other tenants
          continue;
        }
      } else {
        console.log(`⚠️ Organization ${org.name} has no tenant - skipping`);
      }
    }
    
    console.log('\n❌ Project not found in any tenant database');
    console.log('========== CREATE TASK FAILED ==========\n');
    res.status(404).json({ message: 'Project not found' });
    return;
  } catch (error) {
    console.error('\n========== CREATE TASK ERROR ==========');
    console.error('Error details:', error);
    console.error('Stack trace:', (error as Error).stack);
    console.error('========================================\n');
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
    const { title, description, status, assigneeId, priority, dueDate } = req.body;
    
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
            
            // Check if user has permission to update tasks
            const member = organization.members.find(
              (m: any) => m.user.toString() === userId
            );
            
            if (!member) {
              res.status(403).json({ 
                message: 'Access denied. You are not a member of this organization.' 
              });
              return;
            }
            
            const allowedRoles = ['systemAdmin', 'projectManager'];
            let canUpdate = allowedRoles.includes(member.role);
            
            // Project managers can update tasks in their projects
            const tenantProject = await tenantModels.Project.findById(tenantTask.projectId);
            if (member.role === 'projectManager' && tenantProject?.projectManager?.toString() === userId) {
              canUpdate = true;
            }
            
            // Task assignees can update their own tasks
            if (tenantTask.assignee?.toString() === userId) {
              canUpdate = true;
            }
            
            // Task creators can update their own tasks
            if (tenantTask.createdBy?.toString() === userId) {
              canUpdate = true;
            }
            
            if (!canUpdate) {
              res.status(403).json({ 
                message: 'Access denied. Only System Admins, assigned Project Managers, task creators, and task assignees can update tasks.' 
              });
              return;
            }
            
            // If assignee is specified, verify they are a member of the organization
            if (assigneeId) {
              const isMember = organization.members.some(
                (m: any) => m.user.toString() === assigneeId
              );
              
              if (!isMember) {
                res.status(400).json({ 
                  message: 'Assigned user is not a member of this organization.' 
                });
                return;
              }
            }
            
            const updateData: any = {};
            if (title !== undefined) updateData.title = title;
            if (description !== undefined) updateData.description = description;
            if (status !== undefined) updateData.status = status;
            if (assigneeId !== undefined) updateData.assignee = assigneeId;
            if (priority !== undefined) updateData.priority = priority;
            if (dueDate !== undefined) updateData.dueDate = dueDate;

            const updatedTenantTask = await tenantModels.Task.findByIdAndUpdate(
              id,
              updateData,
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
            
            // Check if user has permission to delete tasks
            const member = organization.members.find(
              (m: any) => m.user.toString() === userId
            );
            
            if (!member) {
              res.status(403).json({ 
                message: 'Access denied. You are not a member of this organization.' 
              });
              return;
            }
            
            const allowedRoles = ['systemAdmin', 'projectManager'];
            let canDelete = allowedRoles.includes(member.role);
            
            // Project managers can delete tasks in their projects
            const tenantProject = await tenantModels.Project.findById(tenantTask.projectId);
            if (member && member.role === 'projectManager' && tenantProject?.projectManager?.toString() === userId) {
              canDelete = true;
            }
            
            // Task creators can delete their own tasks
            if (tenantTask.createdBy?.toString() === userId) {
              canDelete = true;
            }
            
            if (!canDelete) {
              res.status(403).json({ 
                message: 'Access denied. Only System Admins, assigned Project Managers, and task creators can delete tasks.' 
              });
              return;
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
            
            // Check if user has permission to move tasks
            const member = organization.members.find(
              (m: any) => m.user.toString() === userId
            );
            
            if (!member) {
              res.status(403).json({ 
                message: 'Access denied. You are not a member of this organization.' 
              });
              return;
            }
            
            const allowedRoles = ['systemAdmin', 'projectManager'];
            let canMove = allowedRoles.includes(member.role);
            
            // Project managers can move tasks in their projects
            const tenantProject = await tenantModels.Project.findById(tenantTask.projectId);
            if (member && member.role === 'projectManager' && tenantProject?.projectManager?.toString() === userId) {
              canMove = true;
            }
            
            // Task assignees can move their own tasks
            if (tenantTask.assignee?.toString() === userId) {
              canMove = true;
            }
            
            // Task creators can move their own tasks
            if (tenantTask.createdBy?.toString() === userId) {
              canMove = true;
            }
            
            if (!canMove) {
              res.status(403).json({ 
                message: 'Access denied. Only System Admins, assigned Project Managers, task creators, and task assignees can move tasks.' 
              });
              return;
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

// Assign task to user
export const assignTask = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { id } = req.params;
    const { assigneeId } = req.body;
    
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
            
            // Check if user has permission to assign tasks
            const member = organization.members.find(
              (m: any) => m.user.toString() === userId
            );
            
            if (!member) {
              res.status(403).json({ 
                message: 'Access denied. You are not a member of this organization.' 
              });
              return;
            }
            
            const allowedRoles = ['systemAdmin', 'projectManager'];
            let canAssign = allowedRoles.includes(member.role);
            
            // Project managers can assign tasks in their projects
            const tenantProject = await tenantModels.Project.findById(tenantTask.projectId);
            if (member && member.role === 'projectManager' && tenantProject?.projectManager?.toString() === userId) {
              canAssign = true;
            }
            
            if (!canAssign) {
              res.status(403).json({ 
                message: 'Access denied. Only System Admins and assigned Project Managers can assign tasks.' 
              });
              return;
            }
            
            // Verify that the assigned user is a member of the organization
            const isMember = organization.members.some(
              (m: any) => m.user.toString() === assigneeId
            );
            
            if (!isMember) {
              res.status(400).json({ 
                message: 'Assigned user is not a member of this organization.' 
              });
              return;
            }
            
            const updatedTenantTask = await tenantModels.Task.findByIdAndUpdate(
              id,
              { assignee: assigneeId },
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
    res.status(500).json({ message: 'Error assigning task', error });
  }
};