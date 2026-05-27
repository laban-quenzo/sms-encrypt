import React, { useState } from "react";
import { register } from "../services/authService";

function Signup({ onShowLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const signup = async () => {
    try {
      await register(username, password);
      alert("Registered successfully. Please login.");
      onShowLogin && onShowLogin();
    } catch (err) {
      alert(err.response?.data?.message || "Registration failed");
    }
  };

  return (
    <div className="auth-card">
      <h2>Sign Up</h2>
      <input className="modern-input" placeholder="Username" onChange={e => setUsername(e.target.value)} />
      <input className="modern-input" type="password" placeholder="Password" onChange={e => setPassword(e.target.value)} />
      <button className="primary" onClick={signup}>Create Account</button>
      <p>
        Already have an account? <button className="secondary" onClick={onShowLogin}>Login</button>
      </p>
    </div>
  );
}

export default Signup;
