import { Request, Response } from 'express';
import Organization, { IOrganization } from '../models/Organization';
import User from '../models/User';
import Tenant from '../models/Tenant';
import { TenantService } from '../services/tenantService';
import { TenantDatabaseManager } from '../services/tenantDatabaseManager';

// Create a new organization
export const createOrganization = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { name, description } = req.body;
    
    // Create a minimal organization reference in main database (for cross-tenant management only)
    const organization = new Organization({
      name,
      description,
      owner: userId,
      members: [{
        user: userId,
        role: 'admin',
        joinedAt: new Date()
      }]
    });
    
    const savedOrganization = await organization.save();
    
    // Automatically create a tenant for this organization
    try {
      const tenantSlug = `${name.toLowerCase().replace(/\s+/g, '-')}-${savedOrganization._id.toString().slice(-6)}`;
      
      const tenant = await TenantService.provisionTenant({
        name: `${name} Tenant`,
        slug: tenantSlug,
        organizationId: savedOrganization._id.toString(),
        databaseConnectionString: process.env.MONGODB_URI || 'mongodb://localhost:27017/'
      });
      
      // Associate the organization with the newly created tenant
      savedOrganization.tenant = tenant._id;
      await savedOrganization.save();
      
      // Create the full organization record in the tenant database (this is where the actual data lives)
      try {
        const tenantModels = await TenantDatabaseManager.getTenantModels(tenant._id.toString());
        const tenantOrganization = new tenantModels.Organization({
          name,
          description,
          owner: userId,
          members: [{
            user: userId,
            role: 'admin',
            joinedAt: new Date()
          }]
        });
        
        await tenantOrganization.save();
      } catch (tenantOrgError) {
        console.error('Error creating organization in tenant database:', tenantOrgError);
      }
      
      // Add organization to user's organizations
      await User.findByIdAndUpdate(userId, {
        $push: { organizations: savedOrganization._id }
      });
      
      // Return the reference organization with tenant information
      const organizationWithTenant = await Organization.findById(savedOrganization._id).populate('tenant');
      
      res.status(201).json(organizationWithTenant);
    } catch (tenantError) {
      // If tenant creation fails, still return the organization but log the error
      console.error('Error creating tenant:', tenantError);
      
      // Add organization to user's organizations
      await User.findByIdAndUpdate(userId, {
        $push: { organizations: savedOrganization._id }
      });
      
      res.status(201).json(savedOrganization);
    }
  } catch (error) {
    res.status(500).json({ message: 'Error creating organization', error });
  }
};

// Get all organizations for a user
export const getUserOrganizations = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    
    // Get organization references from main database
    const organizations = await Organization.find({
      'members.user': userId
    }).populate('tenant');
    
    res.status(200).json(organizations);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching organizations', error });
  }
};

// Get organization by ID
export const getOrganizationById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.userId;
    
    // First get reference from main database
    const organizationRef = await Organization.findOne({
      _id: id,
      'members.user': userId
    }).populate('members.user', 'name email picture').populate('tenant');
    
    if (!organizationRef) {
      res.status(404).json({ message: 'Organization not found or access denied' });
      return;
    }
    
    // If organization has a tenant, get the actual detailed data from tenant database
    if (organizationRef.tenant) {
      try {
        const tenantModels = await TenantDatabaseManager.getTenantModels(organizationRef.tenant.toString());
        const tenantOrganization = await tenantModels.Organization.findById(id);
        if (tenantOrganization) {
          // Return the detailed tenant organization data
          res.status(200).json({
            ...organizationRef.toObject(),
            ...tenantOrganization.toObject()
          });
          return;
        }
      } catch (tenantError) {
        console.error('Error fetching organization from tenant database:', tenantError);
      }
    }
    
    // Fallback to reference data if tenant data unavailable
    res.status(200).json(organizationRef);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching organization', error });
  }
};

// Update organization
export const updateOrganization = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    const userId = (req as any).user.userId;
    
    // Check if user is admin of the organization (check reference in main database)
    const organizationRef = await Organization.findOne({
      _id: id,
      'members.user': userId,
      'members.role': 'admin'
    });
    
    if (!organizationRef) {
      res.status(403).json({ message: 'Access denied. Admin rights required.' });
      return;
    }
    
    // Update reference in main database
    await Organization.findByIdAndUpdate(id, { name, description });
    
    // If organization has a tenant, also update in tenant database
    if (organizationRef.tenant) {
      try {
        const tenantModels = await TenantDatabaseManager.getTenantModels(organizationRef.tenant.toString());
        await tenantModels.Organization.findByIdAndUpdate(
          id,
          { name, description },
          { new: true }
        );
      } catch (tenantError) {
        console.error('Error updating organization in tenant database:', tenantError);
        // Don't fail the request if tenant update fails, but log the error
      }
    }
    
    // Return updated data
    const updatedOrg = await Organization.findById(id).populate('tenant');
    res.status(200).json(updatedOrg);
  } catch (error) {
    res.status(500).json({ message: 'Error updating organization', error });
  }
};

// Delete organization
export const deleteOrganization = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = (req as any).user.userId;
    
    // Check if user is owner of the organization (check reference in main database)
    const organizationRef = await Organization.findOne({
      _id: id,
      owner: userId
    });
    
    if (!organizationRef) {
      res.status(403).json({ message: 'Access denied. Owner rights required.' });
      return;
    }
    
    // If this organization belongs to a tenant, delete the tenant as well
    if (organizationRef.tenant) {
      try {
        await TenantService.hardDeleteTenant(organizationRef.tenant.toString());
      } catch (tenantError) {
        console.error('Error deleting tenant:', tenantError);
      }
    }
    
    // Delete the organization reference from main database
    await Organization.findByIdAndDelete(id);
    
    // Remove organization from all users
    await User.updateMany(
      { organizations: id },
      { $pull: { organizations: id } }
    );
    
    res.status(200).json({ message: 'Organization deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting organization', error });
  }
};

// Add member to organization
export const addMember = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { email, role } = req.body;
    const userId = (req as any).user.userId;
    
    // Check if user is admin of the organization (check reference in main database)
    const organizationRef = await Organization.findOne({
      _id: id,
      'members.user': userId,
      'members.role': 'admin'
    });
    
    if (!organizationRef) {
      res.status(403).json({ message: 'Access denied. Admin rights required.' });
      return;
    }
    
    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    
    // Check if user is already a member (check reference in main database)
    const isMember = organizationRef.members.some(
      (member: any) => member.user.toString() === user._id.toString()
    );
    
    if (isMember) {
      res.status(400).json({ message: 'User is already a member of this organization' });
      return;
    }
    
    // Update reference in main database
    await Organization.findByIdAndUpdate(id, {
      $push: {
        members: {
          user: user._id,
          role: role || 'member',
          joinedAt: new Date()
        }
      }
    });
    
    // If organization has a tenant, also add user to tenant database
    if (organizationRef.tenant) {
      try {
        const tenantModels = await TenantDatabaseManager.getTenantModels(organizationRef.tenant.toString());
        await tenantModels.Organization.findByIdAndUpdate(id, {
          $push: {
            members: {
              user: user._id,
              role: role || 'member',
              joinedAt: new Date()
            }
          }
        });
      } catch (tenantError) {
        console.error('Error updating organization in tenant database:', tenantError);
      }
    }
    
    // Add organization to user's organizations
    await User.findByIdAndUpdate(user._id, {
      $addToSet: { organizations: organizationRef._id }
    });
    
    res.status(200).json({ message: 'Member added successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error adding member', error });
  }
};

// Remove member from organization
export const removeMember = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id, memberId } = req.params;
    const userId = (req as any).user.userId;
    
    // Check if user is admin of the organization (check reference in main database)
    const organizationRef = await Organization.findOne({
      _id: id,
      'members.user': userId,
      'members.role': 'admin'
    });
    
    if (!organizationRef) {
      res.status(403).json({ message: 'Access denied. Admin rights required.' });
      return;
    }
    
    // Check if trying to remove owner
    if (memberId === organizationRef.owner.toString()) {
      res.status(400).json({ message: 'Cannot remove organization owner' });
      return;
    }
    
    // Update reference in main database
    await Organization.findByIdAndUpdate(id, {
      $pull: { members: { user: memberId } }
    });
    
    // If organization has a tenant, also remove user from tenant database
    if (organizationRef.tenant) {
      try {
        const tenantModels = await TenantDatabaseManager.getTenantModels(organizationRef.tenant.toString());
        await tenantModels.Organization.findByIdAndUpdate(id, {
          $pull: { members: { user: memberId } }
        });
      } catch (tenantError) {
        console.error('Error updating organization in tenant database:', tenantError);
      }
    }
    
    // Remove organization from user's organizations
    await User.findByIdAndUpdate(memberId, {
      $pull: { organizations: organizationRef._id }
    });
    
    res.status(200).json({ message: 'Member removed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error removing member', error });
  }
};