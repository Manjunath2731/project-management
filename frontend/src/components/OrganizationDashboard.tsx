import React, { useState } from 'react';
import type { IOrganization, IProject } from '../types';
import { useProjectsByOrg } from '../hooks/useProjectsByOrg';

interface OrganizationDashboardProps {
  organization: IOrganization;
  onBack: () => void;
  onProjectSelect: (project: IProject) => void;
}

const OrganizationDashboard: React.FC<OrganizationDashboardProps> = ({ organization, onBack, onProjectSelect }) => {
  const { projects, loading, error, createProject } = useProjectsByOrg(organization._id);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      await createProject({ 
        name, 
        description, 
        organizationId: organization._id 
      });
      setName('');
      setDescription('');
      setShowCreateForm(false);
    } catch (err) {
      console.error('Failed to create project', err);
    }
  };

  if (loading) return <div className="text-center py-4">Loading projects...</div>;
  if (error) return <div className="text-center py-4 text-red-500">Error: {error}</div>;

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <button
            onClick={onBack}
            className="text-gray-600 hover:text-gray-800 mb-2 flex items-center"
          >
            ← Back to Organizations
          </button>
          <h2 className="text-2xl font-bold text-gray-800">{organization.name}</h2>
          <p className="text-gray-600">{organization.description || 'No description'}</p>
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition duration-200 shadow-md hover:shadow-lg"
        >
          {showCreateForm ? 'Cancel' : 'New Project'}
        </button>
      </div>

      {showCreateForm && (
        <form onSubmit={handleCreateProject} className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200 shadow-md">
          <div className="mb-4">
            <label htmlFor="projectName" className="block text-sm font-medium text-gray-700 mb-1">
              Project Name *
            </label>
            <input
              type="text"
              id="projectName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-800 bg-white shadow-inner"
              required
            />
          </div>
          <div className="mb-4">
            <label htmlFor="projectDescription" className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              id="projectDescription"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-800 bg-white shadow-inner"
              rows={3}
            />
          </div>
          <button
            type="submit"
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition duration-200 font-medium shadow-md hover:shadow-lg"
          >
            Create Project
          </button>
        </form>
      )}

      <div className="mt-8">
        <h3 className="text-xl font-semibold text-gray-800 mb-4">Projects</h3>
        
        {projects.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>No projects found in this organization.</p>
            <p className="mt-2">Create your first project to get started!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((project) => (
              <div
                key={project._id}
                onClick={() => onProjectSelect(project)}
                className="border rounded-lg p-4 cursor-pointer transition duration-200 border-gray-200 hover:border-blue-300 hover:bg-gray-50 shadow-sm hover:shadow-md"
              >
                <h4 className="font-semibold text-lg text-gray-800">{project.name}</h4>
                <p className="text-gray-600 text-sm mt-2 line-clamp-2">
                  {project.description || 'No description'}
                </p>
                <div className="mt-3 text-xs text-gray-500">
                  Created: {new Date(project.createdDate).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default OrganizationDashboard;