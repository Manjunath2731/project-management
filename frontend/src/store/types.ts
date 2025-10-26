import type { IUser, IOrganization, IProject } from '../types';

export interface AuthState {
  user: IUser | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
}

export interface OrganizationState {
  organizations: IOrganization[];
  selectedOrganization: IOrganization | null;
  loading: boolean;
  error: string | null;
}

export interface ProjectState {
  projects: IProject[];
  selectedProject: IProject | null;
  loading: boolean;
  error: string | null;
}