import { useState, useEffect } from 'react';
import { projectApi } from '../services/apiService';
import type { IProject } from '../types';

export const useProjectsByOrg = (organizationId: string | null) => {
  const [projects, setProjects] = useState<IProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProjects = async () => {
    if (!organizationId) {
      setProjects([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await projectApi.getProjectsByOrganization(organizationId);
      setProjects(data);
      setError(null);
    } catch (err) {
      setError('Failed to fetch projects');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const createProject = async (project: { name: string; description: string; organizationId: string }) => {
    try {
      const newProject = await projectApi.createProject(project);
      setProjects(prev => [newProject, ...prev]);
      return newProject;
    } catch (err) {
      setError('Failed to create project');
      console.error(err);
      throw err;
    }
  };

  const updateProject = async (id: string, project: Partial<{ name: string; description: string }>) => {
    try {
      const updatedProject = await projectApi.updateProject(id, project);
      setProjects(prev => prev.map(p => p._id === id ? updatedProject : p));
      return updatedProject;
    } catch (err) {
      setError('Failed to update project');
      console.error(err);
      throw err;
    }
  };

  const deleteProject = async (id: string) => {
    try {
      await projectApi.deleteProject(id);
      setProjects(prev => prev.filter(p => p._id !== id));
    } catch (err) {
      setError('Failed to delete project');
      console.error(err);
      throw err;
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [organizationId]);

  return {
    projects,
    loading,
    error,
    fetchProjects,
    createProject,
    updateProject,
    deleteProject
  };
};