import { useState, useEffect } from 'react';
import { kanbanBoardSectionApi } from '../services/kanbanBoardSectionService';
import type { KanbanBoardSection } from '../services/kanbanBoardSectionService';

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
      const data = await kanbanBoardSectionApi.getKanbanBoardSections(organizationId);
      setSections(data);
      setError(null);
    } catch (err) {
      setError('Failed to fetch Kanban board sections');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const createSection = async (section: Omit<KanbanBoardSection, '_id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const newSection = await kanbanBoardSectionApi.createKanbanBoardSection(section);
      setSections(prev => [...prev, newSection]);
      return newSection;
    } catch (err) {
      setError('Failed to create Kanban board section');
      console.error(err);
      throw err;
    }
  };

  const updateSection = async (id: string, section: Partial<Omit<KanbanBoardSection, '_id' | 'createdAt' | 'updatedAt'>>) => {
    try {
      const updatedSection = await kanbanBoardSectionApi.updateKanbanBoardSection(id, section);
      setSections(prev => prev.map(s => s._id === id ? updatedSection : s));
      return updatedSection;
    } catch (err) {
      setError('Failed to update Kanban board section');
      console.error(err);
      throw err;
    }
  };

  const deleteSection = async (id: string) => {
    try {
      await kanbanBoardSectionApi.deleteKanbanBoardSection(id);
      setSections(prev => prev.filter(s => s._id !== id));
    } catch (err) {
      setError('Failed to delete Kanban board section');
      console.error(err);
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