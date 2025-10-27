import { useState, useEffect } from 'react';
import { kanbanBoardSectionApi } from '../services/kanbanBoardSectionService';
import type { KanbanBoardSection, CreateKanbanBoardSection } from '../services/kanbanBoardSectionService';

export const useKanbanBoardSections = (organizationId: string | null) => {
  const [sections, setSections] = useState<KanbanBoardSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSections = async () => {
    if (!organizationId) {
      setSections([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await kanbanBoardSectionApi.getKanbanBoardSections(organizationId);
      setSections(data);
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to fetch Kanban board sections';
      setError(errorMessage);
      console.error('Error fetching sections:', err);
    } finally {
      setLoading(false);
    }
  };

  const createSection = async (section: Omit<CreateKanbanBoardSection, 'organizationId'>) => {
    try {
      if (!organizationId) {
        throw new Error('Organization ID is required');
      }
      
      setError(null);
      const newSection = await kanbanBoardSectionApi.createKanbanBoardSection({
        ...section,
        organizationId
      });
      setSections(prev => [...prev, newSection]);
      return newSection;
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to create Kanban board section';
      setError(errorMessage);
      console.error('Error creating section:', err);
      throw err;
    }
  };

  const updateSection = async (id: string, section: Partial<Omit<KanbanBoardSection, '_id' | 'createdAt' | 'updatedAt'>>) => {
    try {
      setError(null);
      const updatedSection = await kanbanBoardSectionApi.updateKanbanBoardSection(id, section);
      setSections(prev => prev.map(s => s._id === id ? updatedSection : s));
      return updatedSection;
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to update Kanban board section';
      setError(errorMessage);
      console.error('Error updating section:', err);
      throw err;
    }
  };

  const deleteSection = async (id: string) => {
    try {
      setError(null);
      await kanbanBoardSectionApi.deleteKanbanBoardSection(id);
      setSections(prev => prev.filter(s => s._id !== id));
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to delete Kanban board section';
      setError(errorMessage);
      console.error('Error deleting section:', err);
      throw err;
    }
  };

  useEffect(() => {
    fetchSections();
  }, [organizationId]);

  return {
    sections,
    loading,
    error,
    fetchSections,
    createSection,
    updateSection,
    deleteSection
  };
};