import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function Navbar() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('curaai_token');
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">CuraAI</div>
      <div className="navbar-links">
        <Link to="/">Dashboard</Link>
        <Link to="/upload">Upload</Link>
        <Link to="/timeline">Timeline</Link>
        <Link to="/chat">Chat</Link>
        <Link to="/health-journey">Health Journey</Link>
        <Link to="/profile">Profile</Link>
        <button onClick={handleLogout} className="link-button">
          Logout
        </button>
      </div>
    </nav>
  );
}
