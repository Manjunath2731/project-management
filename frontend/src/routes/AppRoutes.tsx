import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from '../components/LandingPage';
import DashboardWrapper from './DashboardWrapper';
import OrganizationWrapper from './OrganizationWrapper';
import ProjectWrapper from './ProjectWrapper';
import SettingsWrapper from './SettingsWrapper';
import { useAuth } from '../hooks/useAuth';

const AppRoutes: React.FC = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-300">Loading...</p>
        </div>
      </div>
    );
  }

  const handleSignIn = () => {
    window.location.href = 'http://localhost:5000/api/auth/google';
  };

  return (
    <Router>
      <Routes>
        {/* Public routes */}
        <Route 
          path="/" 
          element={isAuthenticated ? <Navigate to="/dashboard" /> : <LandingPage onSignIn={handleSignIn} />} 
        />
        
        {/* Protected routes */}
        <Route path="/dashboard" element={<DashboardWrapper />} />
        <Route path="/organization/:orgId" element={<OrganizationWrapper />} />
        <Route path="/project/:projectId" element={<ProjectWrapper />} />
        <Route path="/settings" element={<SettingsWrapper />} />
        
        {/* Catch all */}
        <Route path="*" element={<Navigate to={isAuthenticated ? "/dashboard" : "/"} />} />
      </Routes>
    </Router>
  );
};

export default AppRoutes;