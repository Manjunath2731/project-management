import { useState, useEffect } from 'react';
import { invitationApi } from '../services/apiService';

export const useInvitations = () => {
  const [invitations, setInvitations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInvitations = async () => {
    try {
      setLoading(true);
      const data = await invitationApi.getUserInvitations();
      setInvitations(data);
      setError(null);
    } catch (err) {
      setError('Failed to fetch invitations');
      console.error('Error fetching invitations:', err);
    } finally {
      setLoading(false);
    }
  };

  const acceptInvitation = async (token: string) => {
    try {
      const result = await invitationApi.acceptInvitation(token);
      // Refresh invitations after accepting
      await fetchInvitations();
      return result;
    } catch (err) {
      setError('Failed to accept invitation');
      console.error('Error accepting invitation:', err);
      throw err;
    }
  };

  const declineInvitation = async (token: string) => {
    try {
      const result = await invitationApi.declineInvitation(token);
      // Refresh invitations after declining
      await fetchInvitations();
      return result;
    } catch (err) {
      setError('Failed to decline invitation');
      console.error('Error declining invitation:', err);
      throw err;
    }
  };

  useEffect(() => {
    fetchInvitations();
  }, []);

  return {
    invitations,
    loading,
    error,
    fetchInvitations,
    acceptInvitation,
    declineInvitation
  };
};