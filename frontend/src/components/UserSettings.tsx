import React, { useState } from 'react';
import { useUser } from '../hooks/useUser';
import { useAppSelector } from '../hooks/useAppSelector';

const UserSettings: React.FC = () => {
  const { user: authUser } = useAppSelector((state: any) => state.auth);
  const { updateUserSettings } = useUser();
  const [apiKey, setApiKey] = useState('');
  const [apiModel, setApiModel] = useState('gemini-pro-latest');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Update local state when user data loads
  React.useEffect(() => {
    if (authUser) {
      // Show placeholder if API key exists, empty otherwise
      setApiKey(authUser.hasApiKey ? '••••••••••••••••' : '');
      setApiModel(authUser.apiModel || 'gemini-pro-latest');
    }
  }, [authUser]);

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

  // if (loading) return <div className="text-center py-4">Loading user settings...</div>;
  // if (error) return <div className="text-center py-4 text-red-500">Error: {error}</div>;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 max-w-2xl mx-auto transition-colors duration-300">
      <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">User Settings</h2>
      
      {message && (
        <div className={`mb-4 p-3 rounded-lg ${
          message.type === 'success' 
            ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200' 
            : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
        }`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSaveSettings}>
        <div className="mb-6">
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Email
          </label>
          <input
            type="email"
            id="email"
            value={authUser?.email || ''}
            disabled
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-white"
          />
        </div>

        <div className="mb-6">
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Name
          </label>
          <input
            type="text"
            id="name"
            value={authUser?.name || ''}
            disabled
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-white"
          />
        </div>

        <div className="mb-6">
          <label htmlFor="apiKey" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Gemini API Key {authUser?.hasApiKey && <span className="text-green-600 dark:text-green-400 text-xs">(Key configured)</span>}
          </label>
          <input
            type="password"
            id="apiKey"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            onFocus={(e) => {
              // Clear placeholder dots when user focuses to enter new key
              if (apiKey === '••••••••••••••••') {
                setApiKey('');
              }
            }}
            placeholder="Enter your Gemini API key"
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-700 shadow-inner transition-all duration-200"
          />
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Your API key is stored securely and never shared with anyone.
          </p>
        </div>

        <div className="mb-6">
          <label htmlFor="apiModel" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            AI Model
          </label>
          <select
            id="apiModel"
            value={apiModel}
            onChange={(e) => setApiModel(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-700 shadow-inner transition-all duration-200"
          >
            <option value="gemini-pro-latest">Gemini Pro (Latest)</option>
            <option value="gemini-1.5-pro-latest">Gemini 1.5 Pro (Latest)</option>
            <option value="gemini-1.5-flash-latest">Gemini 1.5 Flash (Latest)</option>
          </select>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Select the AI model you want to use for task summarization and Q&A.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white px-4 py-2 rounded-lg transition duration-200 font-medium shadow-md hover:shadow-lg transform hover:-translate-y-0.5 flex items-center"
        >
          {saving ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Saving...
            </>
          ) : 'Save Settings'}
        </button>
      </form>
    </div>
  );
};

export default UserSettings;