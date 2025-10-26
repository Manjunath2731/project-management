import React, { useEffect } from 'react';
import OrganizationSelector from '../components/OrganizationSelector';
import DashboardLayout from '../components/DashboardLayout';
import { useAppDispatch, useAppSelector } from '../hooks/useAppSelector';
import { fetchOrganizations, setSelectedOrganization } from '../store/organizationSlice';
import { logout } from '../store/authSlice';
import { useNavigate } from 'react-router-dom';

const DashboardWrapper: React.FC = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user } = useAppSelector((state: any) => state.auth);
  const { organizations, selectedOrganization } = useAppSelector((state: any) => state.organizations);
  const { projects } = useAppSelector((state: any) => state.projects);

  useEffect(() => {
    if (user) {
      dispatch(fetchOrganizations());
    }
  }, [user, dispatch]);

  const handleSelectOrganization = (org: any) => {
    dispatch(setSelectedOrganization(org));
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
      <div className="py-6">
        <OrganizationSelector 
          onOrganizationSelect={handleSelectOrganization}
          selectedOrganization={selectedOrganization}
        />
      </div>
    </DashboardLayout>
  );
};

export default DashboardWrapper;