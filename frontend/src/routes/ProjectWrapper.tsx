import React, { useEffect } from 'react';
import ProjectDashboard from '../components/ProjectDashboard';
import DashboardLayout from '../components/DashboardLayout';
import { useParams, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../hooks/useAppSelector';
import { fetchOrganizations, setSelectedOrganization } from '../store/organizationSlice';
import { fetchProjectsByOrganization } from '../store/projectSlice';
import { logout } from '../store/authSlice';

const ProjectWrapper: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  
  const { user } = useAppSelector((state: any) => state.auth);
  const { organizations, selectedOrganization } = useAppSelector((state: any) => state.organizations);
  const { projects, loading: projectsLoading } = useAppSelector((state: any) => state.projects);

  useEffect(() => {
    if (user) {
      dispatch(fetchOrganizations()).then((result: any) => {
        // Set the selected organization based on the project
        const project = projects.find((p: any) => p._id === projectId);
        if (project) {
          const org = result.payload?.find((o: any) => o._id === project.organization) || null;
          if (org) {
            dispatch(setSelectedOrganization(org));
            // Fetch projects for this organization
            dispatch(fetchProjectsByOrganization(org._id));
          }
        } else {
          // If project not found in current projects array, try to fetch from all organizations
          const orgs = result.payload || [];
          // Fetch projects from all organizations to find the one we need
          orgs.forEach((org: any) => {
            dispatch(fetchProjectsByOrganization(org._id));
          });
        }
      });
    }
  }, [user, projectId, dispatch]);

  const handleSelectOrganization = (org: any) => {
    navigate(`/organization/${org._id}`);
  };

  const handleSelectProject = (project: any) => {
    navigate(`/project/${project._id}`);
  };

  const handleBackToOrganization = () => {
    // Navigate back to the organization that contains this project
    const project = projects.find((p: any) => p._id === projectId);
    if (project) {
      navigate(`/organization/${project.organization}`);
    } else {
      navigate('/dashboard');
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
  };

  // Get user role for the current project
  const getUserRole = () => {
    if (!user || !selectedOrganization) return 'member';
    
    // First check if user is the project manager for this specific project
    const project = projects.find((p: any) => p._id === projectId);
    
    if (project && project.projectManager) {
      const projectManagerId = typeof project.projectManager === 'string' 
        ? project.projectManager 
        : project.projectManager._id;
      
      if (projectManagerId === user._id) {
        return 'projectManager';
      }
    }
    
    // Then check organization role
    if (!selectedOrganization.members || !Array.isArray(selectedOrganization.members)) {
      return 'member';
    }
    
    const member = selectedOrganization.members.find(
      (m: any) => {
        const memberId = typeof m.user === 'string' ? m.user : m.user._id;
        return memberId === user._id;
      }
    );
    
    return member ? member.role : 'member';
  };

  if (!user) {
    return null;
  }

  // Find the selected project
  const selectedProject: any = projects.find((project: any) => project._id === projectId) || null;

  // Show loading state while projects are being fetched
  if (projectsLoading && !selectedProject) {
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
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-300">Loading project...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!selectedProject) {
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
      projects={projects}
      onSelectProject={handleSelectProject}
    >
      <ProjectDashboard
        project={selectedProject}
        onBack={handleBackToOrganization}
        organizationId={selectedProject.organization}
        userRole={getUserRole()}
      />
    </DashboardLayout>
  );
};

export default ProjectWrapper;