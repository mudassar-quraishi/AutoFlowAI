import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Signup from './pages/Signup';
import AdminDashboard from './pages/AdminDashboard';
import EmployeeDashboard from './pages/EmployeeDashboard';

function ProtectedRoute({ children }) {
  const token = localStorage.getItem('token');
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function RoleBasedDashboard() {
  const user = JSON.parse(localStorage.getItem('user'));
  if (!user) return <Navigate to="/login" replace />;
  
  if (user.role === 'ADMIN' || user.role === 'MANAGER') {
    return <AdminDashboard />;
  }
  return <EmployeeDashboard />;
}

export default function App() {
  return (
    <div className="app-shell selection:bg-orange-300/30 selection:text-white">
      <div className="ambient-layer" />
      <Routes>
        <Route path="/login" element={<Login />} />

      <Route path="/signup" element={<Signup />} />
      
      <Route path="/" element={
        <ProtectedRoute>
          <RoleBasedDashboard />
        </ProtectedRoute>
      } />

      {/* Fallback */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </div>
  );
}
