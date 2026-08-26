import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Upload from './pages/Upload';
import Timeline from './pages/Timeline';
import Chat from './pages/Chat';
import Profile from './pages/Profile';
import HealthJourney from './pages/HealthJourney';

function ProtectedRoute({ children }) {
  const token = localStorage.getItem('curaai_token');
  return token ? children : <Navigate to="/login" replace />;
}

function App() {
  const token = localStorage.getItem('curaai_token');

  return (
    <BrowserRouter>
      {token && <Navbar />}
      <div className="page-container">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/upload"
            element={
              <ProtectedRoute>
                <Upload />
              </ProtectedRoute>
            }
          />
          <Route
            path="/timeline"
            element={
              <ProtectedRoute>
                <Timeline />
              </ProtectedRoute>
            }
          />
          <Route
            path="/chat"
            element={
              <ProtectedRoute>
                <Chat />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/health-journey"
            element={
              <ProtectedRoute>
                <HealthJourney />
              </ProtectedRoute>
            }
          />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
