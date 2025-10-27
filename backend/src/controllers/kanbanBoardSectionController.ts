import { Request, Response } from 'express';
import Organization from '../models/Organization';
import Tenant from '../models/Tenant';
import { TenantDatabaseManager } from '../services/tenantDatabaseManager';

// Create a new Kanban board section
export const createKanbanBoardSection = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { title, color, order, organizationId } = req.body;
    
    // Find the organization and verify user is a member
    const organizationRef = await Organization.findOne({
      _id: organizationId,
      'members.user': userId
    }).populate('tenant');
    
    if (!organizationRef) {
      res.status(403).json({ 
        message: 'Access denied. You are not a member of this organization.' 
      });
      return;
    }
    
    // Check if user has permission to create sections (systemAdmin or projectManager)
    const member = organizationRef.members.find(
      (m: any) => m.user.toString() === userId
    );
    
    if (!member) {
      res.status(403).json({ 
        message: 'Access denied. You are not a member of this organization.' 
      });
      return;
    }
    
    const allowedRoles = ['systemAdmin', 'projectManager'];
    const canCreate = allowedRoles.includes(member.role);
    
    if (!canCreate) {
      res.status(403).json({ 
        message: 'Access denied. Only System Admins and Project Managers can create board sections.' 
      });
      return;
    }
    
    // If organization has a tenant, create in tenant database
    if (organizationRef.tenant) {
      try {
        const tenantModels = await TenantDatabaseManager.getTenantModels(organizationRef.tenant.toString());
        // Get the highest order value and increment by 1 if not provided
        const sections = await tenantModels.KanbanBoardSection.find({ organization: organizationId });
        const maxOrder = sections.length > 0 ? Math.max(...sections.map(s => s.order)) : -1;
        const newOrder = order !== undefined ? order : maxOrder + 1;
        
        const kanbanBoardSection = new tenantModels.KanbanBoardSection({
          title,
          color,
          order: newOrder,
          organization: organizationId,
          tenant: organizationRef.tenant
        });
        
        const savedSection = await kanbanBoardSection.save();
        res.status(201).json(savedSection);
        return;
      } catch (tenantError) {
        console.error('Error creating section in tenant database:', tenantError);
        res.status(500).json({ message: 'Error creating section', error: tenantError });
        return;
      }
    }
    
    res.status(404).json({ message: 'Organization tenant not found' });
  } catch (error) {
    res.status(500).json({ message: 'Error creating section', error });
  }
};

// Get all Kanban board sections for an organization
export const getKanbanBoardSections = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { organizationId } = req.params;
    
    // Find the organization and verify user is a member
    const organizationRef = await Organization.findOne({
      _id: organizationId,
      'members.user': userId
    }).populate('tenant');
    
    if (!organizationRef) {
      res.status(403).json({ 
        message: 'Access denied. You are not a member of this organization.' 
      });
      return;
    }
    
    // If organization has a tenant, get sections from tenant database
    if (organizationRef.tenant) {
      try {
        const tenantModels = await TenantDatabaseManager.getTenantModels(organizationRef.tenant.toString());
        const sections = await tenantModels.KanbanBoardSection.find({ organization: organizationId }).sort({ order: 1 });
        res.status(200).json(sections);
        return;
      } catch (tenantError) {
        console.error('Error fetching sections from tenant database:', tenantError);
        res.status(500).json({ message: 'Error fetching sections', error: tenantError });
        return;
      }
    }
    
    res.status(200).json([]);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching sections', error });
  }
};

// Update a Kanban board section
export const updateKanbanBoardSection = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { id } = req.params;
    const { title, color, order } = req.body;
    
    // Find all organizations the user belongs to
    const userOrganizations = await Organization.find({
      'members.user': userId
    }).populate('tenant');
    
    // Search in tenant databases for the section
    for (const org of userOrganizations) {
      if (org.tenant) {
        try {
          const tenantModels = await TenantDatabaseManager.getTenantModels(org.tenant.toString());
          const tenantSection = await tenantModels.KanbanBoardSection.findById(id);
          if (tenantSection) {
            // Check if user is member of this organization
            const organization = await Organization.findOne({
              _id: org._id,
              'members.user': userId
            });
            
            if (!organization) {
              continue; // User is not member of this organization
            }
            
            // Check if user has permission to update sections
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
            const canUpdate = allowedRoles.includes(member.role);
            
            if (!canUpdate) {
              res.status(403).json({ 
                message: 'Access denied. Only System Admins and Project Managers can update board sections.' 
              });
              return;
            }
            
            const updateData: any = {};
            if (title !== undefined) updateData.title = title;
            if (color !== undefined) updateData.color = color;
            if (order !== undefined) updateData.order = order;
            
            const updatedSection = await tenantModels.KanbanBoardSection.findByIdAndUpdate(
              id,
              updateData,
              { new: true }
            );
            
            res.status(200).json(updatedSection);
            return;
          }
        } catch (tenantError) {
          // Continue searching in other tenants
          continue;
        }
      }
    }
    
    res.status(404).json({ message: 'Section not found' });
  } catch (error) {
    res.status(500).json({ message: 'Error updating section', error });
  }
};

// Delete a Kanban board section
export const deleteKanbanBoardSection = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { id } = req.params;
    
    // Find all organizations the user belongs to
    const userOrganizations = await Organization.find({
      'members.user': userId
    }).populate('tenant');
    
    // Search in tenant databases for the section
    for (const org of userOrganizations) {
      if (org.tenant) {
        try {
          const tenantModels = await TenantDatabaseManager.getTenantModels(org.tenant.toString());
          const tenantSection = await tenantModels.KanbanBoardSection.findById(id);
          if (tenantSection) {
            // Check if user is member of this organization
            const organization = await Organization.findOne({
              _id: org._id,
              'members.user': userId
            });
            
            if (!organization) {
              continue; // User is not member of this organization
            }
            
            // Check if user has permission to delete sections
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
            const canDelete = allowedRoles.includes(member.role);
            
            if (!canDelete) {
              res.status(403).json({ 
                message: 'Access denied. Only System Admins and Project Managers can delete board sections.' 
              });
              return;
            }
            
            await tenantModels.KanbanBoardSection.findByIdAndDelete(id);
            
            res.status(200).json({ message: 'Section deleted successfully' });
            return;
          }
        } catch (tenantError) {
          // Continue searching in other tenants
          continue;
        }
      }
    }
    
    res.status(404).json({ message: 'Section not found' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting section', error });
  }
};