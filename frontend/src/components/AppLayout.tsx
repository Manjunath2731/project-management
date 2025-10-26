import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from './DashboardLayout';
import { useAuth } from '../hooks/useAuth';
import { organizationApi, projectApi } from '../services/apiService';
import type { IOrganization, IProject } from '../types';

interface AppLayoutProps {
  children?: React.ReactNode;
}

const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [organizations, setOrganizations] = useState<IOrganization[]>([]);
  const [selectedOrganization, setSelectedOrganization] = useState<IOrganization | null>(null);
  const [projects, setProjects] = useState<IProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchOrganizations();
    }
  }, [user]);

  const fetchOrganizations = async () => {
    try {
      setLoading(true);
      const orgs = await organizationApi.getUserOrganizations();
      setOrganizations(orgs);
      
      // If there's only one organization, select it by default
      if (orgs.length === 1) {
        handleSelectOrganization(orgs[0]);
      }
    } catch (err) {
      console.error('Error fetching organizations:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOrganization = async (org: IOrganization) => {
    setSelectedOrganization(org);
    
    // Fetch projects for the selected organization
    try {
      const orgProjects = await projectApi.getProjectsByOrganization(org._id);
      setProjects(orgProjects);
    } catch (err) {
      console.error('Error fetching projects:', err);
      setProjects([]);
    }
  };

  const handleSelectProject = (project: IProject) => {
    navigate(`/project/${project._id}`);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (!user) {
    return null;
  }

  return (
    <DashboardLayout 
      user={user} 
      onLogout={handleLogout}
      organizations={organizations}
      selectedOrganization={selectedOrganization}
      onSelectOrganization={handleSelectOrganization}
      projects={projects}
      onSelectProject={handleSelectProject}
    >
      {children}
    </DashboardLayout>
  );
};

export default AppLayout;