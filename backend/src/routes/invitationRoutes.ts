import express from 'express';
import {
  inviteUser,
  acceptInvitation,
  declineInvitation,
  getUserInvitations,
  getOrganizationInvitations,
  revokeInvitation
} from '../controllers/invitationController';

const router = express.Router();

// Invite a user to an organization (system admin only)
router.post('/organizations/:id/invite', inviteUser);

// Accept invitation
router.post('/invitations/accept/:token', acceptInvitation);

// Decline invitation
router.post('/invitations/decline/:token', declineInvitation);

// Get pending invitations for current user
router.get('/invitations', getUserInvitations);

// Get all invitations for an organization (system admin only)
router.get('/organizations/:id/invitations', getOrganizationInvitations);

// Revoke an invitation (system admin only)
router.delete('/organizations/:id/invitations/:invitationId', revokeInvitation);

export default router;