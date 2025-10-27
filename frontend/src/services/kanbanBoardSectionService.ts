const API_BASE_URL = 'https://apiteamhive.fun/api';

// Helper function to get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };
};

export interface KanbanBoardSection {
  _id: string;
  title: string;
  color: string;
  order: number;
  organization: string;
  tenant?: string;
  createdAt: string;
  updatedAt: string;
}

export const kanbanBoardSectionApi = {
  // Get all Kanban board sections for an organization
  getKanbanBoardSections: async (organizationId: string): Promise<KanbanBoardSection[]> => {
    const response = await fetch(`${API_BASE_URL}/kanban-board-sections/organization/${organizationId}`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to fetch Kanban board sections');
    }
    return response.json();
  },

  // Create a new Kanban board section
  createKanbanBoardSection: async (section: Omit<KanbanBoardSection, '_id' | 'createdAt' | 'updatedAt'>): Promise<KanbanBoardSection> => {
    const response = await fetch(`${API_BASE_URL}/kanban-board-sections`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(section)
    });
    if (!response.ok) {
      throw new Error('Failed to create Kanban board section');
    }
    return response.json();
  },

  // Update a Kanban board section
  updateKanbanBoardSection: async (id: string, section: Partial<Omit<KanbanBoardSection, '_id' | 'createdAt' | 'updatedAt'>>): Promise<KanbanBoardSection> => {
    const response = await fetch(`${API_BASE_URL}/kanban-board-sections/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(section)
    });
    if (!response.ok) {
      throw new Error('Failed to update Kanban board section');
    }
    return response.json();
  },

  // Delete a Kanban board section
  deleteKanbanBoardSection: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/kanban-board-sections/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to delete Kanban board section');
    }
  }
};