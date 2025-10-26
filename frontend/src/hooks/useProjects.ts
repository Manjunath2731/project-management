import { useState, useEffect } from 'react';
import { projectApi } from '../services/api';
import type { Project } from '../services/api';

export const useProjects = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const data = await projectApi.getAllProjects();
      setProjects(data);
      setError(null);
    } catch (err) {
      setError('Failed to fetch projects');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const createProject = async (project: Omit<Project, '_id' | 'createdDate'>) => {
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

  const updateProject = async (id: string, project: Partial<Omit<Project, '_id' | 'createdDate'>>) => {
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
  }, []);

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