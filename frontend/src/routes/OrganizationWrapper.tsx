import React, { useState, useEffect } from 'react';
import OrganizationDashboard from '../components/OrganizationDashboard';
import DashboardLayout from '../components/DashboardLayout';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { organizationApi, projectApi } from '../services/apiService';
import type { IOrganization, IProject } from '../types';

const OrganizationWrapper: React.FC = () => {
  const { orgId } = useParams<{ orgId: string }>();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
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
      
      // Find the selected organization
      const org = orgs.find((o: IOrganization) => o._id === orgId) || null;
      setSelectedOrganization(org);
      
      // Fetch projects if organization is found
      if (org) {
        const orgProjects = await projectApi.getProjectsByOrganization(org._id);
        setProjects(orgProjects);
      }
    } catch (err) {
      console.error('Error fetching organizations:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOrganization = async (org: IOrganization) => {
    setSelectedOrganization(org);
    navigate(`/organization/${org._id}`);
    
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

  const handleBackToOrganizations = () => {
    navigate('/dashboard');
  };

  const handleLogout = () => {
    logout();
    navigate('/');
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
      />
    </DashboardLayout>
  );
};

export default OrganizationWrapper;