import React from 'react';

const ProtectedRoute = ({ children }) => {
  // For local testing, just render children
  // In production, this would check authentication
  return children;
};

export default ProtectedRoute;
