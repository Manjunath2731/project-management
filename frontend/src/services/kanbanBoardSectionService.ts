const API_BASE_URL = 'http://localhost:5000/api';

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

// Define a separate interface for creating sections that matches the backend expectation
export interface CreateKanbanBoardSection {
  title: string;
  color: string;
  order: number;
  organizationId: string;  // Changed from 'organization' to 'organizationId' to match backend
}

export const kanbanBoardSectionApi = {
  // Get all Kanban board sections for an organization
  getKanbanBoardSections: async (organizationId: string): Promise<KanbanBoardSection[]> => {
    const response = await fetch(`${API_BASE_URL}/kanban-board-sections/organization/${organizationId}`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Failed to fetch Kanban board sections');
    }
    return response.json();
  },

  // Create a new Kanban board section
  createKanbanBoardSection: async (section: CreateKanbanBoardSection): Promise<KanbanBoardSection> => {
    const response = await fetch(`${API_BASE_URL}/kanban-board-sections`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(section)
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Failed to create Kanban board section');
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
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Failed to update Kanban board section');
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
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || 'Failed to delete Kanban board section');
    }
  }
};