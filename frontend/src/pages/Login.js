import React, { useState } from "react";
import axios from "axios";

function Login({ setToken, onShowSignup }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const login = async () => {
    try {
      const res = await axios.post("http://localhost:5000/api/auth/login", { username, password });
      setToken(res.data.accessToken, res.data.isAdmin);
      localStorage.setItem("accessToken", res.data.accessToken);
      localStorage.setItem("refreshToken", res.data.refreshToken);
      localStorage.setItem("userId", res.data.userId);
      localStorage.setItem("username", res.data.username);
    } catch (err) {
      alert(err.response.data.message);
    }
  };

  return (
    <div className="auth-card">
      <h2>Login</h2>
      <input className="modern-input" placeholder="Username" onChange={e => setUsername(e.target.value)} />
      <input className="modern-input" type="password" placeholder="Password" onChange={e => setPassword(e.target.value)} />
      <button className="primary" onClick={login}>Enter Workspace</button>
      <p>
        Don't have an account? <button className="secondary" onClick={onShowSignup}>Sign up</button>
      </p>
    </div>
  );
}

export default Login;
