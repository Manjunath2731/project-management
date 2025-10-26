import React, { useState } from 'react';
import type { IOrganization } from '../types';
import { useOrganizations } from '../hooks/useOrganizations';

interface OrganizationListProps {
  onOrganizationSelect: (organization: IOrganization) => void;
  selectedOrganization: IOrganization | null;
}

const OrganizationList: React.FC<OrganizationListProps> = ({ onOrganizationSelect, selectedOrganization }) => {
  const { organizations, loading, error, createOrganization } = useOrganizations();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleCreateOrganization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      const newOrganization = await createOrganization({ name, description });
      onOrganizationSelect(newOrganization);
      setName('');
      setDescription('');
      setShowCreateForm(false);
    } catch (err) {
      console.error('Failed to create organization', err);
    }
  };

  if (loading) return <div className="text-center py-4">Loading organizations...</div>;
  if (error) return <div className="text-center py-4 text-red-500">Error: {error}</div>;

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Organizations</h2>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition duration-200 shadow-md hover:shadow-lg"
        >
          {showCreateForm ? 'Cancel' : 'New Organization'}
        </button>
      </div>

      {showCreateForm && (
        <form onSubmit={handleCreateOrganization} className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200 shadow-md">
          <div className="mb-4">
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
              Organization Name *
            </label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-800 bg-white shadow-inner"
              required
            />
          </div>
          <div className="mb-4">
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              id="description"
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
            Create Organization
          </button>
        </form>
      )}

      {organizations.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <p>No organizations found.</p>
          <p className="mt-2">Create your first organization to get started!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {organizations.map((organization) => (
            <div
              key={organization._id}
              onClick={() => onOrganizationSelect(organization)}
              className={`border rounded-lg p-4 cursor-pointer transition duration-200 ${
                selectedOrganization?._id === organization._id
                  ? 'border-blue-500 bg-blue-50 shadow-md'
                  : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50 shadow-sm hover:shadow-md'
              }`}
            >
              <h3 className="font-semibold text-lg text-gray-800">{organization.name}</h3>
              <p className="text-gray-600 text-sm mt-2 line-clamp-2">
                {organization.description || 'No description'}
              </p>
              <div className="mt-3 text-xs text-gray-500">
                Created: {new Date(organization.createdAt).toLocaleDateString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OrganizationList;