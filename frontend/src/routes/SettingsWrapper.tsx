import React, { useEffect } from 'react';
import UserSettings from '../components/UserSettings';
import DashboardLayout from '../components/DashboardLayout';
import { useAppDispatch, useAppSelector } from '../hooks/useAppSelector';
import { logout, fetchUserProfile } from '../store/authSlice';
import { useNavigate } from 'react-router-dom';

const SettingsWrapper: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  
  const { user, loading, error } = useAppSelector((state: any) => state.auth);
  const { organizations, selectedOrganization } = useAppSelector((state: any) => state.organizations);
  const { projects } = useAppSelector((state: any) => state.projects);

  // Fetch user profile when component mounts
  useEffect(() => {
    if (!user) {
      dispatch(fetchUserProfile());
    }
  }, [dispatch, user]);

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

  // Show loading state while fetching user profile
  if (loading) {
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
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-indigo-500 mb-2"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading user settings...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (error) {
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
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="text-red-500 mb-2">Error loading user settings</div>
            <button 
              onClick={() => dispatch(fetchUserProfile())}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition duration-200"
            >
              Retry
            </button>
          </div>
        </div>
      </DashboardLayout>
    );
  }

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