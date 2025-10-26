import React, { useState } from 'react';
import { useUser } from '../hooks/useUser';

const UserSettings: React.FC = () => {
  const { user, loading, error, updateUserSettings } = useUser();
  const [apiKey, setApiKey] = useState('');
  const [apiModel, setApiModel] = useState('gemini-pro-latest');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Update local state when user data loads
  React.useEffect(() => {
    if (user) {
      setApiKey(user.apiKey || '');
      setApiModel(user.apiModel || 'gemini-pro-latest');
    }
  }, [user]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      await updateUserSettings({
        apiKey: apiKey || undefined,
        apiModel
      });
      setMessage({ type: 'success', text: 'Settings saved successfully' });
    } catch (err) {
      console.error('Failed to save settings', err);
      setMessage({ type: 'error', text: 'Failed to save settings' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-center py-4">Loading user settings...</div>;
  if (error) return <div className="text-center py-4 text-red-500">Error: {error}</div>;

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">User Settings</h2>
      
      {message && (
        <div className={`mb-4 p-3 rounded-lg ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSaveSettings}>
        <div className="mb-6">
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
            Email
          </label>
          <input
            type="email"
            id="email"
            value={user?.email || ''}
            disabled
            className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg bg-gray-100 text-gray-800"
          />
        </div>

        <div className="mb-6">
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
            Name
          </label>
          <input
            type="text"
            id="name"
            value={user?.name || ''}
            disabled
            className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg bg-gray-100 text-gray-800"
          />
        </div>

        <div className="mb-6">
          <label htmlFor="apiKey" className="block text-sm font-medium text-gray-700 mb-1">
            Gemini API Key
          </label>
          <input
            type="password"
            id="apiKey"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Enter your Gemini API key"
            className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-800 bg-white shadow-inner"
          />
          <p className="mt-1 text-sm text-gray-500">
            Your API key is stored securely and never shared with anyone.
          </p>
        </div>

        <div className="mb-6">
          <label htmlFor="apiModel" className="block text-sm font-medium text-gray-700 mb-1">
            AI Model
          </label>
          <select
            id="apiModel"
            value={apiModel}
            onChange={(e) => setApiModel(e.target.value)}
            className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-800 bg-white shadow-inner"
          >
            <option value="gemini-pro-latest">Gemini Pro (Latest)</option>
            <option value="gemini-1.5-pro-latest">Gemini 1.5 Pro (Latest)</option>
            <option value="gemini-1.5-flash-latest">Gemini 1.5 Flash (Latest)</option>
          </select>
          <p className="mt-1 text-sm text-gray-500">
            Select the AI model you want to use for task summarization and Q&A.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 rounded-lg transition duration-200 font-medium shadow-md hover:shadow-lg"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </form>
    </div>
  );
};

export default UserSettings;