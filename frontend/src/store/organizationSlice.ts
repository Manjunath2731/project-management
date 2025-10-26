import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { organizationApi } from '../services/apiService';
import type { IOrganization } from '../types';
import type { OrganizationState } from './types';

// Define the initial state using the type
const initialState: OrganizationState = {
  organizations: [],
  selectedOrganization: null,
  loading: false,
  error: null,
};

// Async thunks
export const fetchOrganizations = createAsyncThunk(
  'organizations/fetchOrganizations',
  async (_, { rejectWithValue }) => {
    try {
      const organizations = await organizationApi.getUserOrganizations();
      return organizations;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch organizations');
    }
  }
);

export const createOrganization = createAsyncThunk(
  'organizations/createOrganization',
  async (organizationData: { name: string; description?: string }, { rejectWithValue }) => {
    try {
      const newOrganization = await organizationApi.createOrganization(organizationData);
      return newOrganization;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to create organization');
    }
  }
);

// Create the slice
const organizationSlice = createSlice({
  name: 'organizations',
  initialState,
  reducers: {
    setSelectedOrganization: (state, action) => {
      state.selectedOrganization = action.payload;
    },
    clearSelectedOrganization: (state) => {
      state.selectedOrganization = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch organizations
      .addCase(fetchOrganizations.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOrganizations.fulfilled, (state, action) => {
        state.loading = false;
        state.organizations = action.payload;
      })
      .addCase(fetchOrganizations.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // Create organization
      .addCase(createOrganization.fulfilled, (state, action) => {
        state.organizations.push(action.payload);
        state.selectedOrganization = action.payload;
      });
  },
});

export const { setSelectedOrganization, clearSelectedOrganization } = organizationSlice.actions;
export default organizationSlice.reducer;