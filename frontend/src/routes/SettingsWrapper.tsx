import React, { useState } from 'react';
import UserSettings from '../components/UserSettings';
import DashboardLayout from '../components/DashboardLayout';
import { useAuth } from '../hooks/useAuth';
import { organizationApi, projectApi } from '../services/apiService';
import type { IOrganization, IProject } from '../types';
import { useNavigate } from 'react-router-dom';

const SettingsWrapper: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [organizations, setOrganizations] = useState<IOrganization[]>([]);
  const [selectedOrganization, setSelectedOrganization] = useState<IOrganization | null>(null);
  const [projects, setProjects] = useState<IProject[]>([]);
  const [loading, setLoading] = useState(true);

  const handleSelectOrganization = async (org: IOrganization) => {
    setSelectedOrganization(org);
    navigate(`/organization/${org._id}`);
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
      <UserSettings />
    </DashboardLayout>
  );
};

export default SettingsWrapper;