import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { taskApi } from '../services/apiService';
import type { ITask } from '../types';

interface TaskState {
  tasks: ITask[];
  selectedTask: ITask | null;
  loading: boolean;
  error: string | null;
  generatingDescription: boolean;
  generatedDescription: string | null;
}

const initialState: TaskState = {
  tasks: [],
  selectedTask: null,
  loading: false,
  error: null,
  generatingDescription: false,
  generatedDescription: null,
};

// Async thunk for generating task description with AI
export const generateTaskDescription = createAsyncThunk(
  'tasks/generateTaskDescription',
  async ({ title }: { title: string; }, { rejectWithValue }) => {
    try {
      
      const response = await fetch('https://apiteamhive.fun/api/ai/generate-description', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ title })
      });

      if (!response.ok) {
        throw new Error('Failed to generate description');
      }

      const data = await response.json();
      return data.description || data.answer;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to generate description');
    }
  }
);

// Async thunk for fetching tasks by project
export const fetchTasksByProject = createAsyncThunk(
  'tasks/fetchTasksByProject',
  async (projectId: string, { rejectWithValue }) => {
    try {
      const tasks = await taskApi.getTasksByProject(projectId);
      return tasks;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch tasks');
    }
  }
);

// Async thunk for creating a task
export const createTask = createAsyncThunk(
  'tasks/createTask',
  async (taskData: Omit<ITask, '_id' | 'createdAt' | 'updatedAt'>, { rejectWithValue }) => {
    try {
      const newTask = await taskApi.createTask(taskData);
      return newTask;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to create task');
    }
  }
);

// Async thunk for updating a task
export const updateTask = createAsyncThunk(
  'tasks/updateTask',
  async ({ id, ...updateData }: { id: string } & Partial<Omit<ITask, '_id' | 'createdAt' | 'updatedAt'>>, { rejectWithValue }) => {
    try {
      const updatedTask = await taskApi.updateTask(id, updateData);
      return updatedTask;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update task');
    }
  }
);

// Async thunk for deleting a task
export const deleteTask = createAsyncThunk(
  'tasks/deleteTask',
  async (id: string, { rejectWithValue }) => {
    try {
      await taskApi.deleteTask(id);
      return id;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to delete task');
    }
  }
);

// Async thunk for moving a task
export const moveTask = createAsyncThunk(
  'tasks/moveTask',
  async ({ id, status }: { id: string; status: string }, { rejectWithValue }) => {
    try {
      const updatedTask = await taskApi.moveTask(id, status);
      return updatedTask;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to move task');
    }
  }
);

// Async thunk for assigning a task
export const assignTask = createAsyncThunk(
  'tasks/assignTask',
  async ({ id, assigneeId }: { id: string; assigneeId: string }, { rejectWithValue }) => {
    try {
      const updatedTask = await taskApi.assignTask(id, assigneeId);
      return updatedTask;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to assign task');
    }
  }
);

// Create the slice
const taskSlice = createSlice({
  name: 'tasks',
  initialState,
  reducers: {
    setSelectedTask: (state, action: PayloadAction<ITask | null>) => {
      state.selectedTask = action.payload;
    },
    clearSelectedTask: (state) => {
      state.selectedTask = null;
    },
    clearGeneratedDescription: (state) => {
      state.generatedDescription = null;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Generate task description
      .addCase(generateTaskDescription.pending, (state) => {
        state.generatingDescription = true;
        state.error = null;
      })
      .addCase(generateTaskDescription.fulfilled, (state, action) => {
        state.generatingDescription = false;
        state.generatedDescription = action.payload;
      })
      .addCase(generateTaskDescription.rejected, (state, action) => {
        state.generatingDescription = false;
        state.error = action.payload as string;
      })
      // Fetch tasks by project
      .addCase(fetchTasksByProject.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTasksByProject.fulfilled, (state, action) => {
        state.loading = false;
        state.tasks = action.payload;
      })
      .addCase(fetchTasksByProject.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Create task
      .addCase(createTask.fulfilled, (state, action) => {
        state.tasks.unshift(action.payload);
      })
      // Update task
      .addCase(updateTask.fulfilled, (state, action) => {
        const index = state.tasks.findIndex(task => task._id === action.payload._id);
        if (index !== -1) {
          state.tasks[index] = action.payload;
        }
      })
      // Delete task
      .addCase(deleteTask.fulfilled, (state, action) => {
        state.tasks = state.tasks.filter(task => task._id !== action.payload);
      })
      // Move task
      .addCase(moveTask.fulfilled, (state, action) => {
        const index = state.tasks.findIndex(task => task._id === action.payload._id);
        if (index !== -1) {
          state.tasks[index] = action.payload;
        }
      })
      // Assign task
      .addCase(assignTask.fulfilled, (state, action) => {
        const index = state.tasks.findIndex(task => task._id === action.payload._id);
        if (index !== -1) {
          state.tasks[index] = action.payload;
        }
      });
  },
});

export const { setSelectedTask, clearSelectedTask, clearGeneratedDescription, clearError } = taskSlice.actions;
export default taskSlice.reducer;
