import { useState, useEffect } from 'react';
import { organizationApi } from '../services/apiService';
import type { IOrganization } from '../types';

export const useOrganizations = () => {
  const [organizations, setOrganizations] = useState<IOrganization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrganizations = async () => {
    try {
      setLoading(true);
      const data = await organizationApi.getUserOrganizations();
      setOrganizations(data);
      setError(null);
    } catch (err) {
      setError('Failed to fetch organizations');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const createOrganization = async (organization: { name: string; description?: string }) => {
    try {
      const newOrganization = await organizationApi.createOrganization(organization);
      setOrganizations(prev => [newOrganization, ...prev]);
      return newOrganization;
    } catch (err) {
      setError('Failed to create organization');
      console.error(err);
      throw err;
    }
  };

  const updateOrganization = async (id: string, organization: Partial<{ name: string; description?: string }>) => {
    try {
      const updatedOrganization = await organizationApi.updateOrganization(id, organization);
      setOrganizations(prev => prev.map(org => org._id === id ? updatedOrganization : org));
      return updatedOrganization;
    } catch (err) {
      setError('Failed to update organization');
      console.error(err);
      throw err;
    }
  };

  const deleteOrganization = async (id: string) => {
    try {
      await organizationApi.deleteOrganization(id);
      setOrganizations(prev => prev.filter(org => org._id !== id));
    } catch (err) {
      setError('Failed to delete organization');
      console.error(err);
      throw err;
    }
  };

  const addMember = async (id: string, member: { email: string; role?: 'admin' | 'member' }) => {
    try {
      // Note: organizationApi.inviteMember should be used instead of addMember
      // This function is kept for backward compatibility
      await organizationApi.inviteMember(id, member);
      // Refresh the organization data
      fetchOrganizations();
    } catch (err) {
      setError('Failed to add member');
      console.error(err);
      throw err;
    }
  };

  const removeMember = async (id: string, memberId: string) => {
    try {
      await organizationApi.removeMember(id, memberId);
      // Refresh the organization data
      fetchOrganizations();
    } catch (err) {
      setError('Failed to remove member');
      console.error(err);
      throw err;
    }
  };

  useEffect(() => {
    fetchOrganizations();
  }, []);

  return {
    organizations,
    loading,
    error,
    fetchOrganizations,
    createOrganization,
    updateOrganization,
    deleteOrganization,
    addMember,
    removeMember
  };
};