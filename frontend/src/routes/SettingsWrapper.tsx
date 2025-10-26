import React from 'react';
import UserSettings from '../components/UserSettings';
import DashboardLayout from '../components/DashboardLayout';
import { useAppDispatch, useAppSelector } from '../hooks/useAppSelector';
import { logout } from '../store/authSlice';
import { useNavigate } from 'react-router-dom';

const SettingsWrapper: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  
  const { user } = useAppSelector((state: any) => state.auth);
  const { organizations, selectedOrganization } = useAppSelector((state: any) => state.organizations);
  const { projects } = useAppSelector((state: any) => state.projects);

  const handleSelectOrganization = (org: any) => {
    navigate(`/organization/${org._id}`);
  };

  const handleSelectProject = (project: any) => {
    navigate(`/project/${project._id}`);
  };

  const handleLogout = () => {
    dispatch(logout());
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