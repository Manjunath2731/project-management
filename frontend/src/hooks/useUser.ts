import { useState, useEffect } from 'react';
import { userApi } from '../services/apiService';
import type { IUser } from '../types';

export const useUser = () => {
  const [user, setUser] = useState<IUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUserProfile = async () => {
    try {
      console.log('Fetching user profile...');
      setLoading(true);
      setError(null);
      const userData = await userApi.getUserProfile();
      console.log('User profile fetched:', userData);
      setUser(userData);
      return userData;
    } catch (err: any) {
      console.error('Error fetching user profile:', err);
      const errorMessage = err.message || 'Failed to fetch user profile';
      setError(errorMessage);
      setUser(null);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateUserSettings = async (settings: { apiKey?: string; apiModel?: string }) => {
    try {
      const updatedUser = await userApi.updateUserSettings(settings);
      setUser(updatedUser);
      return updatedUser;
    } catch (err) {
      setError('Failed to update user settings');
      console.error(err);
      throw err;
    }
  };

  // We'll rely on the App component to trigger fetchUserProfile when needed
  // useEffect(() => {
  //   fetchUserProfile();
  // }, []);

  return {
    user,
    loading,
    error,
    fetchUserProfile,
    updateUserSettings
  };
};