import React, { useState, useEffect } from "react";
import axios from "axios";

const keypad = {
  2: ['A','B','C'], 3: ['D','E','F'], 4: ['G','H','I'],
  5: ['J','K','L'], 6: ['M','N','O'], 7: ['P','Q','R','S'],
  8: ['T','U','V'], 9: ['W','X','Y','Z']
};

function UserChat() {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedUserName, setSelectedUserName] = useState("");
  const [selectedUserActive, setSelectedUserActive] = useState(false);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState("");
  const [loading, setLoading] = useState(false);
  const token = localStorage.getItem("accessToken");
  const currentUserId = localStorage.getItem("userId");
  const currentUsername = localStorage.getItem("username");

  const encryptMessage = (text) => {
    let result = text.toUpperCase().split("").map(char => {
      if (char === " ") return " ";
      for (let key in keypad) {
        let index = keypad[key].indexOf(char);
        if (index !== -1) return `${key}^${index + 1}`;
      }
      return char;
    });
    return result.join(" ");
  };

  const decryptMessage = (str) => {
    if (!str) return "";
    const tokens = str.split(/\s+/);
    const result = tokens.map(tok => {
      if (tok === "") return '';
      if (tok === " ") return ' ';
      if (tok.includes('^')) {
        const [key, idx] = tok.split('^');
        const arr = keypad[key];
        if (!arr) return tok;
        const i = parseInt(idx, 10) - 1;
        return arr[i] || tok;
      }
      return tok;
    }).join("");
    return result.toLowerCase();
  };

  useEffect(() => {
    fetchUsers();
    // Heartbeat to keep user active
    const heartbeat = setInterval(() => {
      axios.post("http://localhost:5000/api/auth/heartbeat", {}, {
        headers: { Authorization: `Bearer ${token}` }
      }).catch(err => console.log("Heartbeat error:", err));
    }, 30000); // Every 30 seconds

    return () => clearInterval(heartbeat);
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await axios.get("http://localhost:5000/api/auth/admin/users", {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Filter out admin users, show only regular users
      const regularUsers = res.data.filter(u => !u.is_admin);
      setUsers(regularUsers);
    } catch (err) {
      alert("Failed to fetch users: " + err.response?.data?.message);
    } finally {
      setLoading(false);
    }
  };

  const selectUser = async (userId, username, isActive) => {
    setSelectedUser(userId);
    setSelectedUserName(username);
    setSelectedUserActive(isActive);
    setMessageInput("");
    // Fetch conversation with this user
    try {
      const res = await axios.get(`http://localhost:5000/api/auth/messages/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(res.data);
    } catch (err) {
      console.log("No messages yet");
      setMessages([]);
    }
  };

  const sendMessage = async () => {
    if (!messageInput.trim()) return;

    // Encrypt before sending
    const encryptedMessage = encryptMessage(messageInput);

    try {
      await axios.post("http://localhost:5000/api/auth/message", 
        { 
          receiverId: selectedUser, 
          message: encryptedMessage,
          isEncrypted: true 
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      // Add message to local state with sender info
      setMessages([...messages, {
        message: encryptedMessage,
        isEncrypted: true,
        created_at: new Date(),
        sender_name: currentUsername || "You",
        sender_id: currentUserId
      }]);
      setMessageInput("");
      alert("Message sent encrypted!");
    } catch (err) {
      alert("Failed to send message: " + err.response?.data?.message);
    }
  };

  return (
    <div style={{ padding: "20px", display: "flex", gap: "20px" }}>
      <div style={{ flex: "0 0 250px", borderRight: "1px solid #6c0606" }}>
        <h3>Users</h3>
        {loading ? (
          <p>Loading...</p>
        ) : users.length === 0 ? (
          <p>No users available</p>
        ) : (
          <div>
            {users.map(user => (
              <div
                key={user.id}
                onClick={() => selectUser(user.id, user.username, user.is_active)}
                style={{
                  padding: "10px",
                  marginBottom: "5px",
                  backgroundColor: selectedUser === user.id ? "#0b253f" : "#6e6464",
                  color: selectedUser === user.id ? "white" : "black",
                  cursor: "pointer",
                  borderRadius: "5px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center"
                }}
              >
                <span>{user.username}</span>
                <span 
                  style={{
                    width: "10px",
                    height: "10px",
                    borderRadius: "50%",
                    backgroundColor: user.is_active ? "#28a745" : "#6c757d",
                    display: "inline-block"
                  }}
                  title={user.is_active ? "Online" : "Offline"}
                ></span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ flex: 1 }}>
        {selectedUser ? (
          <>
            <h3 style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>Chat with {selectedUserName}</span>
              <span 
                style={{
                  fontSize: "12px",
                  fontWeight: "normal",
                  color: selectedUserActive ? "#010101" : "#000000"
                }}
              >
                {selectedUserActive ? "🟢 Online" : "⚫ Offline"}
              </span>
            </h3>
            <div
              style={{
                border: "1px solid #350909",
                padding: "10px",
                height: "300px",
                overflowY: "auto",
                marginBottom: "10px",
                backgroundColor: "#1816168b"
              }}
            >
              {messages.length === 0 ? (
                <p>No messages yet. Start the conversation!</p>
              ) : (
                messages.map((msg, idx) => {
                  const isCurrentUserMessage = msg.sender_id === parseInt(currentUserId);
                  return (
                    <div 
                      key={idx} 
                      style={{ 
                        marginBottom: "10px", 
                        padding: "10px", 
                        backgroundColor: isCurrentUserMessage ? "#41667e01" : "#fff",
                        borderRadius: "5px",
                        textAlign: isCurrentUserMessage ? "right" : "left",
                        borderLeft: isCurrentUserMessage ? "none" : "3px solid #007bff"
                      }}
                    >
                      <strong style={{ color: isCurrentUserMessage ? "#205e9c" : "#635d5d" }}>
                        {msg.sender_name}
                      </strong>
                      <div style={{ marginTop: "5px", wordWrap: "break-word" }}>
                        {msg.message}
                      </div>
                      <small style={{ color: "#847373" }}>
                        {msg.isEncrypted && "🔒 "} 
                        {new Date(msg.created_at).toLocaleString()}
                      </small>
                    </div>
                  );
                })
              )}
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <div style={{ flex: 1 }}>
                <textarea
                  value={messageInput}
                  onChange={e => setMessageInput(e.target.value)}
                  onKeyPress={e => e.key === "Enter" && sendMessage()}
                  placeholder="Type your message (will be auto-encrypted)..."
                  style={{ width: "100%", padding: "10px", minHeight: "60px" }}
                />
                <small style={{ color: "#666" }}>Message will be encrypted as: {encryptMessage(messageInput)}</small>
              </div>
              <button onClick={sendMessage} style={{ padding: "10px 20px", height: "fit-content" }}>Send</button>
            </div>
          </>
        ) : (
          <p>Select a user to start chatting</p>
        )}
      </div>
    </div>
  );
}



export default UserChat;
