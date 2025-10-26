import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { projectApi } from '../services/apiService';
import type { IProject } from '../types';
import type { ProjectState } from './types';

// Define the initial state using the type
const initialState: ProjectState = {
  projects: [],
  selectedProject: null,
  loading: false,
  error: null,
};

// Async thunks
export const fetchProjectsByOrganization = createAsyncThunk(
  'projects/fetchProjectsByOrganization',
  async (organizationId: string, { rejectWithValue }) => {
    try {
      const projects = await projectApi.getProjectsByOrganization(organizationId);
      return projects;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch projects');
    }
  }
);

export const createProject = createAsyncThunk(
  'projects/createProject',
  async (projectData: { name: string; description: string; organizationId: string }, { rejectWithValue }) => {
    try {
      const newProject = await projectApi.createProject(projectData);
      return newProject;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to create project');
    }
  }
);

export const updateProject = createAsyncThunk(
  'projects/updateProject',
  async ({ id, ...updateData }: { id: string; name?: string; description?: string }, { rejectWithValue }) => {
    try {
      const updatedProject = await projectApi.updateProject(id, updateData);
      return updatedProject;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update project');
    }
  }
);

export const deleteProject = createAsyncThunk(
  'projects/deleteProject',
  async (id: string, { rejectWithValue }) => {
    try {
      await projectApi.deleteProject(id);
      return id;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to delete project');
    }
  }
);

// Create the slice
const projectSlice = createSlice({
  name: 'projects',
  initialState,
  reducers: {
    setSelectedProject: (state, action) => {
      state.selectedProject = action.payload;
    },
    clearSelectedProject: (state) => {
      state.selectedProject = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch projects by organization
      .addCase(fetchProjectsByOrganization.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProjectsByOrganization.fulfilled, (state, action) => {
        state.loading = false;
        state.projects = action.payload;
      })
      .addCase(fetchProjectsByOrganization.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Create project
      .addCase(createProject.fulfilled, (state, action) => {
        state.projects.push(action.payload);
      })
      // Update project
      .addCase(updateProject.fulfilled, (state, action) => {
        const index = state.projects.findIndex(project => project._id === action.payload._id);
        if (index !== -1) {
          state.projects[index] = action.payload;
        }
      })
      // Delete project
      .addCase(deleteProject.fulfilled, (state, action) => {
        state.projects = state.projects.filter(project => project._id !== action.payload);
      });
  },
});

export const { setSelectedProject, clearSelectedProject } = projectSlice.actions;
export default projectSlice.reducer;