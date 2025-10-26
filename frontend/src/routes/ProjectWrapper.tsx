import React, { useState, useEffect } from 'react';
import ProjectDashboard from '../components/ProjectDashboard';
import DashboardLayout from '../components/DashboardLayout';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { organizationApi, projectApi } from '../services/apiService';
import type { IOrganization, IProject } from '../types';
import { useProjects } from '../hooks/useProjects';

const ProjectWrapper: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { projects } = useProjects();
  const [organizations, setOrganizations] = useState<IOrganization[]>([]);
  const [selectedOrganization, setSelectedOrganization] = useState<IOrganization | null>(null);
  const [projectsList, setProjectsList] = useState<IProject[]>([]);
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
    } catch (err) {
      console.error('Error fetching organizations:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOrganization = async (org: IOrganization) => {
    setSelectedOrganization(org);
    navigate(`/organization/${org._id}`);
  };

  const handleSelectProject = (project: IProject) => {
    navigate(`/project/${project._id}`);
  };

  const handleBackToOrganization = () => {
    // In a real implementation, we would navigate back to the organization
    // For now, we'll just go back to the dashboard
    navigate('/dashboard');
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (!user) {
    return null;
  }

  // Find the selected project
  // We need to cast to IProject since the types might not match exactly
  const selectedProject: any = projects.find((project: any) => project._id === projectId) || null;

  if (!selectedProject) {
    return (
      <DashboardLayout 
        user={user} 
        onLogout={handleLogout}
        organizations={organizations}
        selectedOrganization={selectedOrganization}
        onSelectOrganization={handleSelectOrganization}
        projects={projectsList}
        onSelectProject={handleSelectProject}
      >
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
          <div className="text-center">
            <p className="text-gray-600 dark:text-gray-300">Project not found</p>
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
      projects={projectsList}
      onSelectProject={handleSelectProject}
    >
      <ProjectDashboard
        project={selectedProject}
        onBack={handleBackToOrganization}
      />
    </DashboardLayout>
  );
};

export default ProjectWrapper;