import { useState, useEffect } from 'react';
import { organizationApi } from '../services/apiService';
import type { IOrganizationMember } from '../types';

export const useOrganizationMembers = (organizationId: string) => {
  const [members, setMembers] = useState<IOrganizationMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMembers = async () => {
    try {
      setLoading(true);
      const data = await organizationApi.getOrganizationMembers(organizationId);
      setMembers(data);
      setError(null);
    } catch (err) {
      setError('Failed to fetch organization members');
      console.error('Error fetching members:', err);
    } finally {
      setLoading(false);
    }
  };

  const updateMemberRole = async (memberId: string, role: string) => {
    try {
      await organizationApi.updateMemberRole(organizationId, memberId, role);
      // Refresh the members list
      await fetchMembers();
    } catch (err) {
      setError('Failed to update member role');
      console.error('Error updating member role:', err);
      throw err;
    }
  };

  useEffect(() => {
    if (organizationId) {
      fetchMembers();
    }
  }, [organizationId]);

  return {
    members,
    loading,
    error,
    fetchMembers,
    updateMemberRole
  };
};