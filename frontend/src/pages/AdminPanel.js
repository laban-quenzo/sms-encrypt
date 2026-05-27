import React, { useState, useEffect } from "react";
import axios from "axios";

function AdminPanel() {
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userMessages, setUserMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const token = localStorage.getItem("accessToken");

  useEffect(() => {
    fetchUsers();
    fetchMessages();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await axios.get("http://localhost:5000/api/auth/admin/users", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(res.data);
    } catch (err) {
      alert("Failed to fetch users: " + err.response?.data?.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/auth/admin/messages", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(res.data);
    } catch (err) {
      alert("Failed to fetch messages: " + err.response?.data?.message);
    }
  };

  const fetchUserMessages = async (userId) => {
    try {
      const res = await axios.get(`http://localhost:5000/api/auth/admin/user/${userId}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUserMessages(res.data);
      setSelectedUser(userId);
    } catch (err) {
      alert("Failed to fetch user messages: " + err.response?.data?.message);
    }
  };

  const deleteUser = async (userId, username, isAdmin) => {
    if (isAdmin) {
      alert("Cannot delete admin user!");
      return;
    }

    if (window.confirm(`Are you sure you want to delete user '${username}'? This action cannot be undone.`)) {
      try {
        await axios.delete(`http://localhost:5000/api/auth/admin/user/${userId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        alert("User deleted successfully");
        fetchUsers();
      } catch (err) {
        alert("Failed to delete user: " + err.response?.data?.message);
      }
    }
  };

  return (
    <div className="admin-panel">
      <>
        <h1>Admin Panel</h1>

          <div className="admin-section">
            <h2>All Users ({users.length})</h2>
            {loading ? <p>Loading...</p> : (
          <table border="1" style={{ width: "100%", marginBottom: "20px" }}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Username</th>
                <th>Admin</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map(user => (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td>{user.username}</td>
                  <td>{user.is_admin ? "Yes" : "No"}</td>
                  <td>
                    <button onClick={() => fetchUserMessages(user.id)}>
                      View Messages
                    </button>
                    {!user.is_admin && (
                      <button 
                        onClick={() => deleteUser(user.id, user.username, user.is_admin)}
                        style={{ marginLeft: "5px", backgroundColor: "#ff4444", color: "white" }}
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selectedUser && (
        <div className="admin-section">
          <h2>Messages from User ID {selectedUser}</h2>
          {userMessages.length === 0 ? (
            <p>No messages from this user.</p>
          ) : (
            <table border="1" style={{ width: "100%", marginBottom: "20px" }}>
              <thead>
                <tr>
                  <th>Message</th>
                  <th>Receiver ID</th>
                  <th>Encrypted</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {userMessages.map(msg => (
                  <tr key={msg.id}>
                    <td>{msg.message}</td>
                    <td>{msg.receiver_id || "-"}</td>
                    <td>{msg.is_encrypted ? "Yes" : "No"}</td>
                    <td>{new Date(msg.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <div className="admin-section">
        <h2>All Messages ({messages.length})</h2>
        {messages.length === 0 ? (
          <p>No messages yet.</p>
        ) : (
          <table border="1" style={{ width: "100%" }}>
            <thead>
              <tr>
                <th>Sender</th>
                <th>Receiver ID</th>
                <th>Message</th>
                <th>Encrypted</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {messages.slice(0, 50).map(msg => (
                <tr key={msg.id}>
                  <td>{msg.sender_name}</td>
                  <td>{msg.receiver_id || "-"}</td>
                  <td>{msg.message.substring(0, 50)}...</td>
                  <td>{msg.is_encrypted ? "Yes" : "No"}</td>
                  <td>{new Date(msg.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
    </div>
  );
}



export default AdminPanel;
