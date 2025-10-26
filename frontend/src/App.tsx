import React, { useState } from 'react';
import './App.css';
import ProjectList from './components/ProjectList';
import KanbanBoard from './components/KanbanBoard';
import type { Project } from './services/api';

function App() {
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <header className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold text-gray-900">Project Management System</h1>
        </div>
      </header>
      <main>
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          {!selectedProject ? (
            <ProjectList 
              onProjectSelect={setSelectedProject} 
              selectedProject={selectedProject} 
            />
          ) : (
            <div>
              <div className="mb-4">
                <button
                  onClick={() => setSelectedProject(null)}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition duration-200 shadow-md hover:shadow-lg font-medium"
                >
                  ← Back to Projects
                </button>
              </div>
              <KanbanBoard project={selectedProject} />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;