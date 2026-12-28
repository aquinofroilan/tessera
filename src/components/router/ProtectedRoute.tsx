import React from 'react';
import { Navigate, Outlet } from '@tanstack/react-router';
import { useAuthStore } from '@/src/features/auth/stores/authStore';

export const ProtectedRoute = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const sessionVersion = useAuthStore((state) => state.sessionVersion);

  if (!isAuthenticated) {
    return <Navigate to="/auth/signin" replace />;
  }

  return <Outlet key={sessionVersion} />;
};
