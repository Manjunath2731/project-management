import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../hooks/useAppSelector';
import { fetchUserProfile } from '../store/authSlice';
import LandingPage from '../components/LandingPage';
import DashboardWrapper from './DashboardWrapper';
import OrganizationWrapper from './OrganizationWrapper';
import ProjectWrapper from './ProjectWrapper';
import SettingsWrapper from './SettingsWrapper';

const AppRoutes: React.FC = () => {
  const dispatch = useAppDispatch();
  const authState: any = useAppSelector((state: any) => state.auth);

  useEffect(() => {
    // Check for token in URL or localStorage and fetch user profile
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    
    if (token) {
      // Save the token to localStorage
      localStorage.setItem('token', token);
      
      // Remove the token from the URL
      urlParams.delete('token');
      const newUrl = `${window.location.pathname}${urlParams.toString() ? '?' + urlParams.toString() : ''}`;
      window.history.replaceState({}, document.title, newUrl);
      
      // Fetch user profile
      dispatch(fetchUserProfile());
    } else {
      // Check for existing token in localStorage
      const existingToken = localStorage.getItem('token');
      if (existingToken) {
        // Fetch user profile if we have a token
        dispatch(fetchUserProfile());
      }
    }
  }, [dispatch]);

  // if (authState.loading) {
  //   return (
  //     <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
  //       <div className="text-center">
  //         <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
  //         <p className="mt-4 text-gray-600 dark:text-gray-300">Loading...</p>
  //       </div>
  //     </div>
  //   );
  // }

  const handleSignIn = () => {
    window.location.href = 'https://apiteamhive.fun/api/auth/google';
  };

  return (
    <Router>
      <Routes>
        {/* Public routes */}
        <Route 
          path="/" 
          element={authState.isAuthenticated ? <Navigate to="/dashboard" /> : <LandingPage onSignIn={handleSignIn} />} 
        />
        
        {/* Protected routes */}
        <Route path="/dashboard" element={<DashboardWrapper />} />
        <Route path="/organization/:orgId" element={<OrganizationWrapper />} />
        <Route path="/project/:projectId" element={<ProjectWrapper />} />
        <Route path="/settings" element={<SettingsWrapper />} />
        
        {/* Catch all */}
        <Route path="*" element={<Navigate to={authState.isAuthenticated ? "/dashboard" : "/"} />} />
      </Routes>
    </Router>
  );
};

export default AppRoutes;