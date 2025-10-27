import { useState, useEffect } from 'react';
import { authApi } from '../services/apiService';
import { userApi } from '../services/apiService';
import type { IUser } from '../types';

export const useAuth = () => {
  const [user, setUser] = useState<IUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUserProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const userData = await userApi.getUserProfile();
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

  const login = () => {
    window.location.href = 'https://apiteamhive.fun/api/auth/google';
  };

  const logout = () => {
    authApi.clearToken();
    setUser(null);
  };

  useEffect(() => {
    // Check if there's a token in the URL (from OAuth redirect)
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    
    if (token) {
      // Save the token to localStorage
      authApi.setToken(token);
      
      // Remove the token from the URL
      urlParams.delete('token');
      const newUrl = `${window.location.pathname}${urlParams.toString() ? '?' + urlParams.toString() : ''}`;
      window.history.replaceState({}, document.title, newUrl);
      
      // Fetch user profile
      fetchUserProfile()
        .catch((err) => {
          console.error('Error fetching user profile:', err);
        });
    } else {
      // Check for existing token in localStorage
      const existingToken = authApi.getToken();
      if (existingToken) {
        // Fetch user profile if we have a token
        fetchUserProfile()
          .catch((err) => {
            console.error('Error fetching user profile:', err);
          });
      } else {
        setLoading(false);
      }
    }
  }, []);

  return {
    isAuthenticated: !!user,
    user,
    loading,
    error,
    login,
    logout,
    fetchUserProfile
  };
};