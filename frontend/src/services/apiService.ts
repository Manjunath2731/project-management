// apiService.ts
const API_BASE_URL = 'http://localhost:5000/api';

// Helper function to get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };
};

// Auth API
export const authApi = {
  // This would be called after Google OAuth redirect
  setToken: (token: string) => {
    console.log('Setting token:', token);
    localStorage.setItem('token', token);
  },
  
  getToken: () => {
    const token = localStorage.getItem('token');
    console.log('Getting token:', token);
    return token;
  },
  
  clearToken: () => {
    console.log('Clearing token');
    localStorage.removeItem('token');
  }
};

// User API
export const userApi = {
  // Get user profile
  getUserProfile: async () => {
    console.log('Making request to get user profile');
    const headers = getAuthHeaders();
    console.log('Headers:', headers);
    
    const response = await fetch(`${API_BASE_URL}/users/profile`, {
      headers: headers
    });
    
    console.log('Response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('API Error Response:', errorText);
      throw new Error(`Failed to fetch user profile: ${response.status} ${response.statusText} - ${errorText}`);
    }
    
    const data = await response.json();
    console.log('User profile data:', data);
    return data;
  },

  // Update user settings (API key and model)
  updateUserSettings: async (settings: { apiKey?: string; apiModel?: string }) => {
    const response = await fetch(`${API_BASE_URL}/users/settings`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(settings)
    });
    if (!response.ok) {
      throw new Error('Failed to update user settings');
    }
    return response.json();
  },

  // Get user's organizations
  getUserOrganizations: async () => {
    const response = await fetch(`${API_BASE_URL}/users/organizations`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to fetch user organizations');
    }
    return response.json();
  }
};

// Organization API
export const organizationApi = {
  // Create a new organization
  createOrganization: async (organization: { name: string; description?: string }) => {
    const response = await fetch(`${API_BASE_URL}/organizations`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(organization)
    });
    if (!response.ok) {
      throw new Error('Failed to create organization');
    }
    return response.json();
  },

  // Get all organizations for a user
  getUserOrganizations: async () => {
    const response = await fetch(`${API_BASE_URL}/organizations`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to fetch organizations');
    }
    return response.json();
  },

  // Get organization by ID
  getOrganizationById: async (id: string) => {
    const response = await fetch(`${API_BASE_URL}/organizations/${id}`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to fetch organization');
    }
    return response.json();
  },

  // Update organization
  updateOrganization: async (id: string, organization: Partial<{ name: string; description?: string }>) => {
    const response = await fetch(`${API_BASE_URL}/organizations/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(organization)
    });
    if (!response.ok) {
      throw new Error('Failed to update organization');
    }
    return response.json();
  },

  // Delete organization
  deleteOrganization: async (id: string) => {
    const response = await fetch(`${API_BASE_URL}/organizations/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to delete organization');
    }
  },

  // Invite member to organization
  inviteMember: async (id: string, member: { email: string; role?: string }) => {
    const response = await fetch(`${API_BASE_URL}/organizations/${id}/invite`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(member)
    });
    if (!response.ok) {
      throw new Error('Failed to invite member');
    }
    return response.json();
  },

  // Remove member from organization
  removeMember: async (id: string, memberId: string) => {
    const response = await fetch(`${API_BASE_URL}/organizations/${id}/members/${memberId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to remove member');
    }
    return response.json();
  },

  // Update member role
  updateMemberRole: async (id: string, memberId: string, role: string) => {
    const response = await fetch(`${API_BASE_URL}/organizations/${id}/members/${memberId}/role`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ role })
    });
    if (!response.ok) {
      throw new Error('Failed to update member role');
    }
    return response.json();
  },

  // Get organization members
  getOrganizationMembers: async (id: string) => {
    const response = await fetch(`${API_BASE_URL}/organizations/${id}/members`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to fetch organization members');
    }
    return response.json();
  }
};

// Invitation API
export const invitationApi = {
  // Get user's pending invitations
  getUserInvitations: async () => {
    const response = await fetch(`${API_BASE_URL}/invitations`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to fetch invitations');
    }
    return response.json();
  },

  // Accept invitation
  acceptInvitation: async (token: string) => {
    const response = await fetch(`${API_BASE_URL}/invitations/accept/${token}`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to accept invitation');
    }
    return response.json();
  },

  // Decline invitation
  declineInvitation: async (token: string) => {
    const response = await fetch(`${API_BASE_URL}/invitations/decline/${token}`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to decline invitation');
    }
    return response.json();
  },

  // Get organization invitations (system admin only)
  getOrganizationInvitations: async (organizationId: string) => {
    const response = await fetch(`${API_BASE_URL}/organizations/${organizationId}/invitations`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to fetch organization invitations');
    }
    return response.json();
  },

  // Revoke invitation (system admin only)
  revokeInvitation: async (organizationId: string, invitationId: string) => {
    const response = await fetch(`${API_BASE_URL}/organizations/${organizationId}/invitations/${invitationId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to revoke invitation');
    }
    return response.json();
  }
};

// Projects API
export const projectApi = {
  // Get all projects for an organization
  getProjectsByOrganization: async (organizationId: string) => {
    const response = await fetch(`${API_BASE_URL}/projects/organization/${organizationId}`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to fetch projects');
    }
    return response.json();
  },

  // Get project by ID
  getProjectById: async (id: string) => {
    const response = await fetch(`${API_BASE_URL}/projects/${id}`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to fetch project');
    }
    return response.json();
  },

  // Create a new project
  createProject: async (project: { name: string; description: string; organizationId: string }) => {
    const response = await fetch(`${API_BASE_URL}/projects`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(project)
    });
    if (!response.ok) {
      throw new Error('Failed to create project');
    }
    return response.json();
  },

  // Update a project
  updateProject: async (id: string, project: Partial<{ name: string; description: string }>) => {
    const response = await fetch(`${API_BASE_URL}/projects/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(project)
    });
    if (!response.ok) {
      throw new Error('Failed to update project');
    }
    return response.json();
  },

  // Delete a project
  deleteProject: async (id: string) => {
    const response = await fetch(`${API_BASE_URL}/projects/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to delete project');
    }
  },

  // Assign project manager
  assignProjectManager: async (id: string, projectManagerId: string) => {
    const response = await fetch(`${API_BASE_URL}/projects/${id}/assign-manager`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ projectManagerId })
    });
    if (!response.ok) {
      throw new Error('Failed to assign project manager');
    }
    return response.json();
  },
};

// Tasks API
export const taskApi = {
  // Get all tasks for a project
  getTasksByProject: async (projectId: string) => {
    const response = await fetch(`${API_BASE_URL}/tasks/project/${projectId}`, {
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to fetch tasks');
    }
    return response.json();
  },

  // Create a new task
  createTask: async (task: { title: string; description: string; status: 'todo' | 'inProgress' | 'done'; projectId: string; assigneeId?: string; priority?: 'low' | 'medium' | 'high'; dueDate?: string }) => {
    const response = await fetch(`${API_BASE_URL}/tasks`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(task)
    });
    if (!response.ok) {
      throw new Error('Failed to create task');
    }
    return response.json();
  },

  // Update a task
  updateTask: async (id: string, task: Partial<{ title: string; description: string; status: 'todo' | 'inProgress' | 'done'; assigneeId?: string; assignee?: string; priority?: 'low' | 'medium' | 'high'; dueDate?: string }>) => {
    const response = await fetch(`${API_BASE_URL}/tasks/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(task)
    });
    if (!response.ok) {
      throw new Error('Failed to update task');
    }
    return response.json();
  },

  // Delete a task
  deleteTask: async (id: string) => {
    const response = await fetch(`${API_BASE_URL}/tasks/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!response.ok) {
      throw new Error('Failed to delete task');
    }
  },

  // Move a task to a different column
  moveTask: async (id: string, status: 'todo' | 'inProgress' | 'done') => {
    const response = await fetch(`${API_BASE_URL}/tasks/${id}/move`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status })
    });
    if (!response.ok) {
      throw new Error('Failed to move task');
    }
    return response.json();
  },

  // Assign task to user
  assignTask: async (id: string, assigneeId: string) => {
    const response = await fetch(`${API_BASE_URL}/tasks/${id}/assign`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ assigneeId })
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
  summarizeProjectTasks: async (projectId: string) => {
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
  answerTaskQuestion: async (taskId: string, question: string) => {
    const response = await fetch(`${API_BASE_URL}/ai/answer/${taskId}`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ question })
    });
    if (!response.ok) {
      throw new Error('Failed to answer question');
    }
    const data = await response.json();
    return data.answer;
  },
};