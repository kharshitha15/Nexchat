import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { WebSocketProvider } from './context/WebSocketContext';
import { ChatProvider } from './context/ChatContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import ChatDashboard from './pages/ChatDashboard';

function App() {
  return (
    <AuthProvider>
      <WebSocketProvider>
        <ChatProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              {/* Private Protected Routes */}
              <Route element={<ProtectedRoute />}>
                <Route path="/dashboard" element={<ChatDashboard />} />
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
              </Route>

              {/* Fallback Catch-all Route */}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
        </ChatProvider>
      </WebSocketProvider>
    </AuthProvider>
  );
}

export default App;
