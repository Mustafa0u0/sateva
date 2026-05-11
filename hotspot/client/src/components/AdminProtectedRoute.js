import React from 'react';

const AdminProtectedRoute = ({ children }) => {
  // For local testing, just render children
  // In production, this would check admin authentication
  return children;
};

export default AdminProtectedRoute;
