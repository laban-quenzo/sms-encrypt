const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/userModel");
const Message = require("../models/messageModel");

const router = express.Router();

// Middleware to check authentication (no admin required)
const authenticate = async (req, res, next) => {
  const authHeader = req.header("Authorization");
  if (!authHeader) return res.status(401).json({ message: "No token" });

  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;

  try {
    const decoded = jwt.verify(token, "SECRET_KEY");
    req.user = decoded;
    next();
  } catch (err) {
    console.error("Auth error:", err);
    res.status(401).json({ message: "Invalid token: " + err.message });
  }
};

router.post("/register", async (req, res) => {
  const { username, password } = req.body;
  try {
    const existing = await User.findByUsername(username);
    if (existing) return res.status(400).json({ message: "User already exists" });
    
    // Check if an admin already exists
    const adminExists = await User.findAdminUser();
    const isFirstUser = (await User.count()) === 0;
    
    const hashed = await bcrypt.hash(password, 10);
    // First user becomes admin, rest are regular users
    await User.create(username, hashed, isFirstUser);
    res.json({ message: "User registered successfully" });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({ message: "Server error: " + err.message });
  }
});

router.post("/login", async (req, res) => {
  const { username, password } = req.body;
  try {
    const user = await User.findByUsername(username);
    if (!user) return res.status(400).json({ message: "User not found" });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid password" });

    // Set user as active
    await User.setActive(user.id);

    const accessToken = jwt.sign({ id: user.id }, "SECRET_KEY", { expiresIn: "15m" });
    const refreshToken = jwt.sign({ id: user.id }, "REFRESH_SECRET_KEY", { expiresIn: "7d" });
    
    // Save refresh token to database
    await User.saveRefreshToken(user.id, refreshToken);
    
    res.json({ 
      accessToken, 
      refreshToken,
      isAdmin: user.is_admin, 
      userId: user.id, 
      username: user.username 
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error: " + err.message });
  }
});

// Refresh access token
router.post("/refresh", async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(401).json({ message: "No refresh token" });

  try {
    const decoded = jwt.verify(refreshToken, "REFRESH_SECRET_KEY");
    const user = await User.findById(decoded.id);
    
    // Verify refresh token matches stored token
    const storedToken = await User.getRefreshToken(decoded.id);
    if (refreshToken !== storedToken) {
      return res.status(401).json({ message: "Invalid refresh token" });
    }

    // Generate new access token
    const newAccessToken = jwt.sign({ id: user.id }, "SECRET_KEY", { expiresIn: "15m" });
    res.json({ accessToken: newAccessToken });
  } catch (err) {
    console.error("Token refresh error:", err);
    res.status(401).json({ message: "Invalid refresh token: " + err.message });
  }
});

// Save message
router.post("/message", async (req, res) => {
  const authHeader = req.header("Authorization");
  if (!authHeader) return res.status(401).json({ message: "No token" });
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;

  let decoded;
  try {
    decoded = jwt.verify(token, "SECRET_KEY");
  } catch (err) {
    console.error("Message auth error:", err);
    return res.status(401).json({ message: "Invalid token: " + err.message });
  }

  try {
    const { receiverId, message, isEncrypted } = req.body;
    await Message.create(decoded.id, receiverId, message, isEncrypted);
    res.json({ message: "Message saved" });
  } catch (err) {
    console.error("Message save error:", err);
    res.status(500).json({ message: "Server error: " + err.message });
  }
});

// Get conversation between current user and another user
router.get("/messages/:userId", async (req, res) => {
  const authHeader = req.header("Authorization");
  if (!authHeader) return res.status(401).json({ message: "No token" });
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;

  let decoded;
  try {
    decoded = jwt.verify(token, "SECRET_KEY");
  } catch (err) {
    console.error("Get messages auth error:", err);
    return res.status(401).json({ message: "Invalid token: " + err.message });
  }

  try {
    const messages = await Message.findByReceiverIdAndSenderId(req.params.userId, decoded.id);
    res.json(messages);
  } catch (err) {
    console.error("Get messages error:", err);
    res.status(500).json({ message: "Server error: " + err.message });
  }
});

// Get all users
router.get("/admin/users", authenticate, async (req, res) => {
  try {
    const users = await User.findAll();
    res.json(users);
  } catch (err) {
    console.error("Error fetching users:", err);
    res.status(500).json({ message: "Server error: " + err.message });
  }
});

// Get all messages
router.get("/admin/messages", authenticate, async (req, res) => {
  try {
    const messages = await Message.findAll();
    res.json(messages);
  } catch (err) {
    console.error("Error fetching messages:", err);
    res.status(500).json({ message: "Server error: " + err.message });
  }
});

// Get user's messages
router.get("/admin/user/:userId/messages", authenticate, async (req, res) => {
  try {
    const messages = await Message.findBySenderId(req.params.userId);
    res.json(messages);
  } catch (err) {
    console.error("Error fetching user messages:", err);
    res.status(500).json({ message: "Server error: " + err.message });
  }
});

// Delete user
router.delete("/admin/user/:userId", authenticate, async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.userId);
    if (!targetUser) return res.status(404).json({ message: "User not found" });
    
    // Cannot delete the admin user
    if (targetUser.is_admin) {
      return res.status(403).json({ message: "Cannot delete admin user" });
    }
    
    // Delete user and their messages
    await User.delete(req.params.userId);
    res.json({ message: "User deleted successfully" });
  } catch (err) {
    console.error("Error deleting user:", err);
    res.status(500).json({ message: "Server error: " + err.message });
  }
});

// Heartbeat - keep user active
router.post("/heartbeat", authenticate, async (req, res) => {
  try {
    await User.setActive(req.user.id);
    res.json({ message: "User active" });
  } catch (err) {
    console.error("Heartbeat error:", err);
    res.status(500).json({ message: "Server error: " + err.message });
  }
});

// Get user status
router.get("/user/:userId/status", authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ 
      id: user.id,
      username: user.username,
      is_active: user.is_active,
      last_active: user.last_active
    });
  } catch (err) {
    console.error("Error fetching user status:", err);
    res.status(500).json({ message: "Server error: " + err.message });
  }
});

// Logout - set user as inactive
router.post("/logout", authenticate, async (req, res) => {
  try {
    await User.setInactive(req.user.id);
    res.json({ message: "Logged out successfully" });
  } catch (err) {
    console.error("Logout error:", err);
    res.status(500).json({ message: "Server error: " + err.message });
  }
});

module.exports = router;
