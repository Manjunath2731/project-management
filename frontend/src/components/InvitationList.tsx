import React, { useState } from 'react';
import { useInvitations } from '../hooks/useInvitations';

const InvitationList: React.FC = () => {
  const { invitations, loading, error, acceptInvitation, declineInvitation } = useInvitations();
  const [processing, setProcessing] = useState<string | null>(null);

  const handleAccept = async (token: string) => {
    try {
      setProcessing(token);
      await acceptInvitation(token);
    } catch (err) {
      console.error('Failed to accept invitation', err);
    } finally {
      setProcessing(null);
    }
  };

  const handleDecline = async (token: string) => {
    try {
      setProcessing(token);
      await declineInvitation(token);
    } catch (err) {
      console.error('Failed to decline invitation', err);
    } finally {
      setProcessing(null);
    }
  };

  if (loading) return <div className="text-center py-4">Loading invitations...</div>;
  if (error) return <div className="text-center py-4 text-red-500">Error: {error}</div>;

  if (invitations.length === 0) return null;

  return (
    <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900 rounded-lg border border-blue-200 dark:border-blue-700">
      <h3 className="text-lg font-semibold text-blue-800 dark:text-blue-200 mb-3">Pending Invitations</h3>
      <div className="space-y-3">
        {invitations.map((invitation: any) => (
          <div 
            key={invitation._id} 
            className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-white dark:bg-gray-700 rounded-lg shadow"
          >
            <div className="mb-2 sm:mb-0">
              <h4 className="font-medium text-gray-800 dark:text-white">{invitation.organization?.name}</h4>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Role: {invitation.role} | Invited by: {invitation.invitedBy?.name || 'Unknown'}
              </p>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => handleAccept(invitation.token)}
                disabled={processing === invitation.token}
                className="px-3 py-1 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-sm rounded-lg transition duration-200"
              >
                {processing === invitation.token ? 'Accepting...' : 'Accept'}
              </button>
              <button
                onClick={() => handleDecline(invitation.token)}
                disabled={processing === invitation.token}
                className="px-3 py-1 bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white text-sm rounded-lg transition duration-200"
              >
                {processing === invitation.token ? 'Declining...' : 'Decline'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default InvitationList;