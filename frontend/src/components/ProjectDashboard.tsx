import React from 'react';
import type { IProject } from '../types';
import NotionBoard from './NotionBoard';
import KanbanBoard from './KanbanBoard';

interface ProjectDashboardProps {
  project: IProject;
  onBack: () => void;
  organizationId: string;
  userRole?: string; // Add userRole prop
}

const ProjectDashboard: React.FC<ProjectDashboardProps> = ({ project, onBack, organizationId, userRole }) => {
  // Using Notion view by default and pass userRole to NotionBoard
  return (
    <div>
      {/* <NotionBoard 
        project={project} 
        onBack={onBack} 
        organizationId={organizationId} 
        userRole={userRole} 
      /> */}
      {/* You can switch to NotionBoard by uncommenting the above lines and commenting out the KanbanBoard below */}
      <KanbanBoard 
        project={project} 
        userRole={userRole} 
        organizationId={organizationId} 
      />
    </div>
  );
};

export default ProjectDashboard;