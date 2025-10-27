// api.ts
const API_BASE_URL = 'https://apiteamhive.fun/api';


// Helper function to get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };
};

export interface Project {
  _id: string;
  name: string;
  description: string;
  createdDate: string;
}

export interface Task {
  _id: string;
  title: string;
  description: string;
  status: 'todo' | 'inProgress' | 'done';
  projectId: string;
  createdAt: string;
  updatedAt: string;
  assignee?: string;
  priority?: 'low' | 'medium' | 'high';
  dueDate?: string;
}

// Projects API
export const projectApi = {
  // Get all projects
  getAllProjects: async (): Promise<Project[]> => {
    const response = await fetch(`${API_BASE_URL}/projects`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to fetch projects');
    }
    return response.json();
  },

  // Get project by ID
  getProjectById: async (id: string): Promise<Project> => {
    const response = await fetch(`${API_BASE_URL}/projects/${id}`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to fetch project');
    }
    return response.json();
  },

  // Create a new project
  createProject: async (project: Omit<Project, '_id' | 'createdDate'>): Promise<Project> => {
    const response = await fetch(`${API_BASE_URL}/projects`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(project),
    });
    if (!response.ok) {
      throw new Error('Failed to create project');
    }
    return response.json();
  },

  // Update a project
  updateProject: async (id: string, project: Partial<Omit<Project, '_id' | 'createdDate'>>): Promise<Project> => {
    const response = await fetch(`${API_BASE_URL}/projects/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(project),
    });
    if (!response.ok) {
      throw new Error('Failed to update project');
    }
    return response.json();
  },

  // Delete a project
  deleteProject: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/projects/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to delete project');
    }
  },
};

// Tasks API
export const taskApi = {
  // Get all tasks for a project
  getTasksByProject: async (projectId: string): Promise<Task[]> => {
    const response = await fetch(`${API_BASE_URL}/tasks/project/${projectId}`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to fetch tasks');
    }
    return response.json();
  },

  // Create a new task
  createTask: async (task: Omit<Task, '_id' | 'createdAt' | 'updatedAt'>): Promise<Task> => {
    const response = await fetch(`${API_BASE_URL}/tasks`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(task),
    });
    if (!response.ok) {
      throw new Error('Failed to create task');
    }
    return response.json();
  },

  // Update a task
  updateTask: async (id: string, task: Partial<Omit<Task, '_id' | 'createdAt' | 'updatedAt'>>): Promise<Task> => {
    const response = await fetch(`${API_BASE_URL}/tasks/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(task),
    });
    if (!response.ok) {
      throw new Error('Failed to update task');
    }
    return response.json();
  },

  // Delete a task
  deleteTask: async (id: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/tasks/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to delete task');
    }
  },

  // Move a task to a different column
  moveTask: async (id: string, status: 'todo' | 'inProgress' | 'done'): Promise<Task> => {
    const response = await fetch(`${API_BASE_URL}/tasks/${id}/move`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });
    if (!response.ok) {
      throw new Error('Failed to move task');
    }
    return response.json();
  },

  // Assign task to user
  assignTask: async (id: string, assigneeId: string): Promise<Task> => {
    const response = await fetch(`${API_BASE_URL}/tasks/${id}/assign`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ assigneeId }),
    });
    if (!response.ok) {
      throw new Error('Failed to assign task');
    }
    return response.json();
  },
};

// AI API
export const aiApi = {
  // Summarize all tasks in a project
  summarizeProjectTasks: async (projectId: string): Promise<string> => {
    const response = await fetch(`${API_BASE_URL}/ai/summarize/${projectId}`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to summarize tasks');
    }
    const data = await response.json();
    return data.summary;
  },

  // Answer a question about a specific task
  answerTaskQuestion: async (taskId: string, question: string): Promise<string> => {
    const response = await fetch(`${API_BASE_URL}/ai/answer/${taskId}`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ question }),
    });
    if (!response.ok) {
      throw new Error('Failed to answer question');
    }
    const data = await response.json();
    return data.answer;
  },
};