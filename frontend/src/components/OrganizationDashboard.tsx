import React, { useState } from 'react';
import type { IOrganization, IProject, IOrganizationMember } from '../types';
import { useProjectsByOrg } from '../hooks/useProjectsByOrg';
import { organizationApi, invitationApi } from '../services/apiService';
import { useOrganizationMembers } from '../hooks/useOrganizationMembers';
import { useAppDispatch } from '../hooks/useAppSelector';
import { fetchOrganizations } from '../store/organizationSlice';

interface OrganizationDashboardProps {
  organization: IOrganization;
  onBack: () => void;
  onProjectSelect: (project: IProject) => void;
  userRole?: string; // Make userRole optional and add default value
}

const OrganizationDashboard: React.FC<OrganizationDashboardProps> = ({ 
  organization, 
  onBack, 
  onProjectSelect, 
  userRole = 'member'// Default to 'member' if not provided
}) => {
  const dispatch = useAppDispatch();
  const { projects, loading, error, createProject } = useProjectsByOrg(organization._id);
  const { members, loading: membersLoading, error: membersError, updateMemberRole, fetchMembers } = useOrganizationMembers(organization._id);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [showMembers, setShowMembers] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [invitations, setInvitations] = useState<any[]>([]);
  const [showInvitations, setShowInvitations] = useState(false);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      const newProject = await createProject({ 
        name, 
        description, 
        organizationId: organization._id 
      });
      onProjectSelect(newProject);
      setName('');
      setDescription('');
      setShowCreateForm(false);
    } catch (err) {
      console.error('Failed to create project', err);
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    try {
      await organizationApi.inviteMember(organization._id, { 
        email: inviteEmail, 
        role: inviteRole 
      });
      
      // Clear form
      setInviteEmail('');
      setInviteRole('member');
      
      // Refresh invitations and members immediately
      await fetchInvitations();
      await fetchMembers();
      
      // Also refresh organizations in Redux store
      dispatch(fetchOrganizations());
      
      // Show success message
      alert('Invitation sent successfully!');
    } catch (err: any) {
      console.error('Failed to invite member', err);
      alert(err.message || 'Failed to invite member. Please try again.');
    }
  };

  const handleUpdateRole = async (memberId: string, role: string) => {
    try {
      await updateMemberRole(memberId, role);
      // Refresh organizations in Redux store
      dispatch(fetchOrganizations());
    } catch (err) {
      console.error('Failed to update member role', err);
      alert('Failed to update member role. Please try again.');
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!confirm('Are you sure you want to remove this member?')) {
      return;
    }
    
    try {
      await organizationApi.removeMember(organization._id, memberId);
      // Refresh members and organizations immediately
      await fetchMembers();
      dispatch(fetchOrganizations());
      alert('Member removed successfully!');
    } catch (err) {
      console.error('Failed to remove member', err);
      alert('Failed to remove member. Please try again.');
    }
  };

  const fetchInvitations = async () => {
    try {
      const data = await invitationApi.getOrganizationInvitations(organization._id);
      setInvitations(data);
    } catch (err) {
      console.error('Failed to fetch invitations', err);
    }
  };

  const handleRevokeInvitation = async (invitationId: string) => {
    if (!confirm('Are you sure you want to revoke this invitation?')) {
      return;
    }
    
    try {
      await invitationApi.revokeInvitation(organization._id, invitationId);
      // Refresh invitations immediately
      await fetchInvitations();
      alert('Invitation revoked successfully!');
    } catch (err) {
      console.error('Failed to revoke invitation', err);
      alert('Failed to revoke invitation. Please try again.');
    }
  };

  console.log('User role:', userRole);
  const isSystemAdmin = userRole === 'systemAdmin';

  if (loading) return <div className="text-center py-4">Loading projects...</div>;
  if (error) return <div className="text-center py-4 text-red-500">Error: {error}</div>;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 transition-colors duration-300">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div className="flex-1">
          <button
            onClick={onBack}
            className="text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100 mb-2 flex items-center transition-colors duration-200"
          >
            ← Back to Organizations
          </button>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center">
              <span className="text-indigo-600 dark:text-indigo-400 font-bold text-xl">
                {organization.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white">{organization.name}</h2>
              <p className="text-gray-600 dark:text-gray-400">{organization.description || 'No description'}</p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {isSystemAdmin && (
            <>
              <button
                onClick={() => {
                  setShowMembers(!showMembers);
                  if (!showMembers) {
                    fetchInvitations();
                  }
                }}
                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
              >
                {showMembers ? 'Hide Members' : 'Manage Members'}
              </button>
              <button
                onClick={() => setShowCreateForm(!showCreateForm)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
              >
                {showCreateForm ? 'Cancel' : 'New Project'}
              </button>

            </>
          )}
          {!isSystemAdmin && (
            <button
              onClick={() => setShowMembers(!showMembers)}
              className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
            >
              {showMembers ? 'Hide Members' : 'View Members'}
            </button>
          )}
        </div>
      </div>

      {showMembers && (
        <div className="mb-8 p-6 bg-gray-50 dark:bg-gray-700 rounded-xl border border-gray-200 dark:border-gray-600 shadow-lg transition-all duration-300">
          <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-4">Organization Members</h3>
          
          {isSystemAdmin && (
            <>
              {/* Invite Member Form */}
              <form onSubmit={handleInviteMember} className="mb-6 p-4 bg-white dark:bg-gray-600 rounded-lg shadow">
                <h4 className="font-medium text-gray-800 dark:text-white mb-3">Invite New Member</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="inviteEmail" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      id="inviteEmail"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-600"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="inviteRole" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Role
                    </label>
                    <select
                      id="inviteRole"
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-600"
                    >
                      <option value="member">Member</option>
                      <option value="developer">Developer</option>
                      <option value="tester">Tester</option>
                      <option value="maintainer">Maintainer</option>
                      <option value="projectManager">Project Manager</option>
                      <option value="admin">Admin</option>
                      <option value="systemAdmin">System Admin</option>
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition duration-200"
                    >
                      Invite
                    </button>
                  </div>
                </div>
              </form>

              {/* Pending Invitations */}
              <div className="mb-6">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-medium text-gray-800 dark:text-white">Pending Invitations</h4>
                  <button 
                    onClick={() => setShowInvitations(!showInvitations)}
                    className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    {showInvitations ? 'Hide' : 'Show'}
                  </button>
                </div>
                
                {showInvitations && (
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                      <thead className="bg-gray-100 dark:bg-gray-600">
                        <tr>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                            Email
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                            Role
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                            Invited By
                          </th>
                          <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white dark:bg-gray-700 divide-y divide-gray-200 dark:divide-gray-600">
                        {invitations.map((invitation: any) => (
                          <tr key={invitation._id}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                              {invitation.email}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                              {invitation.role}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                              {invitation.invitedBy?.name || 'Unknown'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              <button
                                onClick={() => handleRevokeInvitation(invitation._id)}
                                className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                              >
                                Revoke
                              </button>
                            </td>
                          </tr>
                        ))}
                        {invitations.length === 0 && (
                          <tr>
                            <td colSpan={4} className="px-6 py-4 text-center text-sm text-gray-500 dark:text-gray-400">
                              No pending invitations
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Members List */}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-100 dark:bg-gray-600">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Member
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Role
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                    Joined
                  </th>
                  {isSystemAdmin && (
                    <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-700 divide-y divide-gray-200 dark:divide-gray-600">
                {members.map((member: IOrganizationMember) => {
                  // Get user ID whether it's a string or populated object
                  const userId = typeof member.user === 'string' ? member.user : member.user._id;
                  const userName = typeof member.user === 'string' ? userId : member.user.name || 'Unknown';
                  const userEmail = typeof member.user === 'string' ? '' : (member.user.email || '');
                  const userPicture = typeof member.user === 'string' ? null : (member.user.picture || null);
                  
                  return (
                  <tr key={userId}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {userPicture ? (
                          <img
                            src={userPicture}
                            alt={userName}
                            className="w-10 h-10 rounded-full object-cover mr-3"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-semibold mr-3">
                            {userName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {userName}
                          </div>
                          {userEmail && (
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              {userEmail}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {isSystemAdmin ? (
                        <select
                          value={member.role}
                          onChange={(e) => handleUpdateRole(userId, e.target.value)}
                          className="text-sm rounded-lg border border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white dark:bg-gray-600 text-gray-800 dark:text-white"
                        >
                          <option value="member">Member</option>
                          <option value="developer">Developer</option>
                          <option value="tester">Tester</option>
                          <option value="maintainer">Maintainer</option>
                          <option value="projectManager">Project Manager</option>
                          <option value="admin">Admin</option>
                          <option value="systemAdmin">System Admin</option>
                        </select>
                      ) : (
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {member.role}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {new Date(member.joinedAt).toLocaleDateString()}
                    </td>
                    {isSystemAdmin && (
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleRemoveMember(userId)}
                          className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                        >
                          Remove
                        </button>
                      </td>
                    )}
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showCreateForm && isSystemAdmin && (
        <form onSubmit={handleCreateProject} className="mb-8 p-6 bg-gray-50 dark:bg-gray-700 rounded-xl border border-gray-200 dark:border-gray-600 shadow-lg transition-all duration-300">
          <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-4">Create New Project</h3>
          <div className="mb-4">
            <label htmlFor="projectName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Project Name *
            </label>
            <input
              type="text"
              id="projectName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-600 shadow-inner transition-all duration-200"
              required
            />
          </div>
          <div className="mb-4">
            <label htmlFor="projectDescription" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description
            </label>
            <textarea
              id="projectDescription"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-600 shadow-inner transition-all duration-200"
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors duration-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition duration-200 font-medium shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
            >
              Create Project
            </button>
          </div>
        </form>
      )}

      <div className="mt-8">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-semibold text-gray-800 dark:text-white">Projects</h3>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            {projects.length} project{projects.length !== 1 ? 's' : ''}
          </span>
        </div>
        
        {projects.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 dark:bg-gray-700 rounded-xl shadow-sm">
            <div className="mx-auto w-16 h-16 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h4 className="mt-4 text-lg font-medium text-gray-900 dark:text-white">No projects yet</h4>
            <p className="mt-2 text-gray-500 dark:text-gray-400">
              {isSystemAdmin 
                ? "Get started by creating a new project." 
                : "No projects available. Contact your system administrator to create projects."}
            </p>
            {isSystemAdmin && (
              <button
                onClick={() => setShowCreateForm(true)}
                className="mt-4 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition duration-200"
              >
                Create Project
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projects.map((project: IProject) => (
              <div
                key={project._id}
                onClick={() => onProjectSelect(project)}
                className="border border-gray-200 dark:border-gray-700 rounded-xl p-5 cursor-pointer transition-all duration-300 bg-white dark:bg-gray-700 hover:shadow-lg hover:border-indigo-300 dark:hover:border-indigo-500 transform hover:-translate-y-1"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h4 className="font-semibold text-lg text-gray-800 dark:text-white truncate">{project.name}</h4>
                    <p className="text-gray-600 dark:text-gray-400 text-sm mt-2 line-clamp-2">
                      {project.description || 'No description'}
                    </p>
                  </div>
                  <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center ml-3">
                    <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                      {project.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                </div>
                <div className="mt-4 flex items-center text-xs text-gray-500 dark:text-gray-400">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Created {new Date(project.createdDate).toLocaleDateString()}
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