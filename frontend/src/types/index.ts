export interface IUser {
  _id: string;
  googleId: string;
  email: string;
  name: string;
  picture?: string;
  apiKey?: string;
  apiModel?: string;
  organizations: string[];
  createdAt: string;
  updatedAt: string;
}

export interface IOrganization {
  _id: string;
  name: string;
  description?: string;
  owner: string;
  members: {
    user: string;
    role: 'admin' | 'member';
    joinedAt: string;
  }[];
  projects: string[];
  createdAt: string;
  updatedAt: string;
}

export interface IProject {
  _id: string;
  name: string;
  description: string;
  createdDate: string;
  organization: string;
}

export interface ITask {
  _id: string;
  title: string;
  description: string;
  status: 'todo' | 'inProgress' | 'done';
  projectId: string;
  organization: string;
  createdAt: string;
  updatedAt: string;
}