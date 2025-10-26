import React from 'react';
import type { IProject } from '../types';
import NotionBoard from './NotionBoard';

interface ProjectDashboardProps {
  project: IProject;
  onBack: () => void;
  organizationId: string;
}

const ProjectDashboard: React.FC<ProjectDashboardProps> = ({ project, onBack, organizationId }) => {
  // Using Notion view by default
  return <NotionBoard project={project} onBack={onBack} organizationId={organizationId} />;
};

export default ProjectDashboard;