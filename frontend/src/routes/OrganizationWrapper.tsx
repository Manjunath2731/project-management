import React, { useEffect } from 'react';
import OrganizationDashboard from '../components/OrganizationDashboard';
import DashboardLayout from '../components/DashboardLayout';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../hooks/useAppSelector';
import { fetchOrganizations, setSelectedOrganization } from '../store/organizationSlice';
import { fetchProjectsByOrganization } from '../store/projectSlice';
import { logout } from '../store/authSlice';

const OrganizationWrapper: React.FC = () => {
  const { orgId } = useParams<{ orgId: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  
  const { user } = useAppSelector((state: any) => state.auth);
  const { organizations, selectedOrganization } = useAppSelector((state: any) => state.organizations);
  const { projects } = useAppSelector((state: any) => state.projects);

  useEffect(() => {
    if (user) {
      dispatch(fetchOrganizations()).then((result: any) => {
        // Find the selected organization
        const org = result.payload?.find((o: any) => o._id === orgId) || null;
        if (org) {
          dispatch(setSelectedOrganization(org));
          dispatch(fetchProjectsByOrganization(org._id));
        }
      });
    }
  }, [user, orgId, dispatch]);

  const handleSelectOrganization = (org: any) => {
    dispatch(setSelectedOrganization(org));
    navigate(`/organization/${org._id}`);
    
    // Fetch projects for the selected organization
    dispatch(fetchProjectsByOrganization(org._id));
  };

  const handleSelectProject = (project: any) => {
    navigate(`/project/${project._id}`);
  };

  const handleBackToOrganizations = () => {
    navigate('/dashboard');
  };

  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
  };

  // Get user role for the current organization
  const getUserRole = () => {
    if (!user || !selectedOrganization) return 'member';
    
    // Make sure members array exists
    if (!selectedOrganization.members || !Array.isArray(selectedOrganization.members)) {
      return 'member';
    }
    
    const member = selectedOrganization.members.find(
      (m: any) => m.user === user._id
    );
    
    return member ? member.role : 'member';
  };

  if (!user) {
    return null;
  }

  if (!selectedOrganization) {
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
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
          <div className="text-center">
            <p className="text-gray-600 dark:text-gray-300">Organization not found</p>
          </div>
        </div>
      </DashboardLayout>
    );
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
      <OrganizationDashboard
        organization={selectedOrganization}
        onBack={handleBackToOrganizations}
        onProjectSelect={handleSelectProject}
        userRole={getUserRole()}
      />
    </DashboardLayout>
  );
};

export default OrganizationWrapper;