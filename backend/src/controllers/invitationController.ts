import { Request, Response } from 'express';
import Organization from '../models/Organization';
import User from '../models/User';
import Invitation, { IInvitation } from '../models/Invitation';
import { TenantDatabaseManager } from '../services/tenantDatabaseManager';
import crypto from 'crypto';

// Invite a user to an organization
export const inviteUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { id: organizationId } = req.params;
    const { email, role } = req.body;

    // Check if user is system admin of the organization
    const organization = await Organization.findOne({
      _id: organizationId,
      'members.user': userId,
      'members.role': 'systemAdmin'
    });

    if (!organization) {
      res.status(403).json({ message: 'Access denied. Only system admins can invite users.' });
      return;
    }

    // Check if the invited user is already a member of the organization
    // First, find the user by email
    const invitedUser = await User.findOne({ email });
    
    if (invitedUser) {
      // If user exists, check if they're already a member
      const isMember = organization.members.some(
        (member: any) => member.user.toString() === invitedUser._id.toString()
      );

      if (isMember) {
        res.status(400).json({ message: 'User is already a member of this organization' });
        return;
      }
    }

    // Check if invitation already exists
    const existingInvitation = await Invitation.findOne({
      email,
      organization: organizationId,
      status: 'pending'
    });

    if (existingInvitation) {
      res.status(400).json({ message: 'Invitation already sent to this email' });
      return;
    }

    // Create invitation token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    // Create invitation
    const invitation = new Invitation({
      email,
      organization: organizationId,
      invitedBy: userId,
      role: role || 'member',
      token,
      expiresAt
    });

    await invitation.save();

    // TODO: Send email invitation (implementation depends on email service)

    res.status(201).json({ 
      message: 'Invitation sent successfully',
      invitationId: invitation._id
    });
  } catch (error) {
    res.status(500).json({ message: 'Error inviting user', error });
  }
};

// Accept invitation
export const acceptInvitation = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { token } = req.params;

    // Find invitation
    const invitation = await Invitation.findOne({
      token,
      status: 'pending',
      expiresAt: { $gt: new Date() }
    }).populate('organization');

    if (!invitation) {
      res.status(400).json({ message: 'Invalid or expired invitation' });
      return;
    }

    // Check if user email matches invitation email
    const user = await User.findById(userId);
    if (!user || user.email !== invitation.email) {
      res.status(400).json({ message: 'Invitation email does not match user email' });
      return;
    }

    // Check if user is already a member
    const organization = await Organization.findById(invitation.organization._id);
    if (!organization) {
      res.status(404).json({ message: 'Organization not found' });
      return;
    }

    const isMember = organization.members.some(
      (member: any) => member.user.toString() === userId
    );

    if (isMember) {
      // Update invitation status
      await Invitation.findByIdAndUpdate(invitation._id, { status: 'accepted' });
      res.status(200).json({ message: 'You are already a member of this organization' });
      return;
    }

    // Add user to organization in main database
    await Organization.findByIdAndUpdate(invitation.organization._id, {
      $push: {
        members: {
          user: userId,
          role: invitation.role,
          joinedAt: new Date()
        }
      }
    });

    // Add organization to user's organizations
    await User.findByIdAndUpdate(userId, {
      $addToSet: { organizations: invitation.organization._id }
    });

    // If organization has a tenant, also add user to tenant database
    if (organization.tenant) {
      try {
        const tenantModels = await TenantDatabaseManager.getTenantModels(organization.tenant.toString());
        await tenantModels.Organization.findByIdAndUpdate(invitation.organization._id, {
          $push: {
            members: {
              user: userId,
              role: invitation.role,
              joinedAt: new Date()
            }
          }
        });
      } catch (tenantError) {
        console.error('Error updating organization in tenant database:', tenantError);
      }
    }

    // Update invitation status
    await Invitation.findByIdAndUpdate(invitation._id, { status: 'accepted' });

    res.status(200).json({ 
      message: 'Invitation accepted successfully',
      organizationId: invitation.organization._id
    });
  } catch (error) {
    res.status(500).json({ message: 'Error accepting invitation', error });
  }
};

// Decline invitation
export const declineInvitation = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { token } = req.params;

    // Find invitation
    const invitation = await Invitation.findOne({
      token,
      status: 'pending',
      expiresAt: { $gt: new Date() }
    }).populate('organization');

    if (!invitation) {
      res.status(400).json({ message: 'Invalid or expired invitation' });
      return;
    }

    // Check if user email matches invitation email
    const user = await User.findById(userId);
    if (!user || user.email !== invitation.email) {
      res.status(400).json({ message: 'Invitation email does not match user email' });
      return;
    }

    // Update invitation status
    await Invitation.findByIdAndUpdate(invitation._id, { status: 'declined' });

    res.status(200).json({ message: 'Invitation declined successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error declining invitation', error });
  }
};

// Get pending invitations for a user
export const getUserInvitations = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    
    // Get user email
    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Find pending invitations
    const invitations = await Invitation.find({
      email: user.email,
      status: 'pending',
      expiresAt: { $gt: new Date() }
    }).populate('organization').populate('invitedBy');

    res.status(200).json(invitations);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching invitations', error });
  }
};

// Get organization invitations (system admin only)
export const getOrganizationInvitations = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { id: organizationId } = req.params;

    // Check if user is system admin of the organization
    const organization = await Organization.findOne({
      _id: organizationId,
      'members.user': userId,
      'members.role': 'systemAdmin'
    });

    if (!organization) {
      res.status(403).json({ message: 'Access denied. Only system admins can view invitations.' });
      return;
    }

    // Find all invitations for this organization
    const invitations = await Invitation.find({
      organization: organizationId
    }).populate('invitedBy');

    res.status(200).json(invitations);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching organization invitations', error });
  }
};

// Revoke invitation (system admin only)
export const revokeInvitation = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { id: organizationId, invitationId } = req.params;

    // Check if user is system admin of the organization
    const organization = await Organization.findOne({
      _id: organizationId,
      'members.user': userId,
      'members.role': 'systemAdmin'
    });

    if (!organization) {
      res.status(403).json({ message: 'Access denied. Only system admins can revoke invitations.' });
      return;
    }

    // Find and delete invitation
    const invitation = await Invitation.findOneAndDelete({
      _id: invitationId,
      organization: organizationId
    });

    if (!invitation) {
      res.status(404).json({ message: 'Invitation not found' });
      return;
    }

    res.status(200).json({ message: 'Invitation revoked successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error revoking invitation', error });
  }
};