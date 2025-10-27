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

export type MemberRole = 'systemAdmin' | 'projectManager' | 'developer' | 'maintainer' | 'tester' | 'admin' | 'member';

export interface IOrganizationMember {
  user: string | IUser; // Can be either ID string or populated user object
  role: MemberRole;
  joinedAt: string;
}

export interface IOrganization {
  _id: string;
  name: string;
  description?: string;
  owner: string;
  members: IOrganizationMember[];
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
  projectManager?: string;
}

export interface ITask {
  _id: string;
  title: string;
  description: string;
  status: string;
  projectId: string;
  organization: string;
  assignee?: string;
  createdBy: string;
  dueDate?: string;
  priority: 'low' | 'medium' | 'high';
  createdAt: string;
  updatedAt: string;
}