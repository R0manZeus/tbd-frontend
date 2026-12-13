import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthProvider';

interface AdminRouteProps { children: React.ReactNode; }

const AdminRoute: React.FC<AdminRouteProps> = ({ children }) => {
  const { ready, authenticated, isAdmin } = useAuth();
  if (!ready) return <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">Checking permissions...</div>;
  if (!authenticated || !isAdmin) return <Navigate to="/app" replace />;
  return <>{children}</>;
};

export default AdminRoute;
