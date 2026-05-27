import React, { useState, useEffect } from "react";
import axios from "axios";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Encryptor from "./pages/Encryptor";
import AdminPanel from "./pages/AdminPanel";

function App() {
  const [token, setToken] = useState(localStorage.getItem("accessToken"));
  const [view, setView] = useState("login");
  const [isAdmin, setIsAdmin] = useState(localStorage.getItem("isAdmin") === "true");
  const [username, setUsername] = useState(localStorage.getItem("username") || "User");
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    const accessToken = localStorage.getItem("accessToken");
    try {
      if (accessToken) {
        await axios.post("http://localhost:5000/api/auth/logout", {}, {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
      }
    } catch (err) {
      console.log("Logout request error:", err?.response?.data || err.message);
    }

    localStorage.clear();
    setToken(null);
    setIsAdmin(false);
    setView("login");
    setLoggingOut(false);
  };

  const handleLogin = (token, isAdminFlag) => {
    setToken(token);
    setIsAdmin(isAdminFlag);
    localStorage.setItem("isAdmin", isAdminFlag);
  };

  // Navigation Bar Component
  const NavBar = () => (
    <nav className="navbar">
      <div className="navbar-brand">SMS Encryptor</div>
      <div className="navbar-actions">
        <div className="navbar-user">
          <div className="navbar-user-icon">{username.charAt(0).toUpperCase()}</div>
          <span>{username}</span>
        </div>
        <button 
          className="danger" 
          onClick={handleLogout} 
          disabled={loggingOut}
        >
          <span>Logout</span>
          <span>🚪</span>
        </button>
      </div>
    </nav>
  );

  if (!token) {
    return view === "login" ? (
      <Login setToken={handleLogin} onShowSignup={() => setView("signup")} />
    ) : (
      <Signup onShowLogin={() => setView("login")} />
    );
  }

  // If admin, show admin panel
  if (isAdmin) {
    return (
      <div className="app-wrapper">
        <NavBar />
        <div style={{ padding: "2rem" }}>
          <button onClick={() => setIsAdmin(false)} className="secondary" style={{ marginBottom: "20px" }}>
            ← Back to Encryptor
          </button>
          <AdminPanel />
        </div>
      </div>
    );
  }

  return (
    <div className="app-wrapper">
      <NavBar />
      <Encryptor />
    </div>
  );
}


const themeToggle = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const body = document.body;

themeToggle.addEventListener('click', () => {
  body.classList.toggle('light-mode');
  
  // Update Icon and Save Preference
  if (body.classList.contains('light-mode')) {
    themeIcon.innerText = '☀️';
    localStorage.setItem('theme', 'light');
  } else {
    themeIcon.innerText = '🌙';
    localStorage.setItem('theme', 'dark');
  }
});

// Check for saved user preference on load
if (localStorage.getItem('theme') === 'light') {
  body.classList.add('light-mode');
  themeIcon.innerText = '☀️';
}

export default App;
