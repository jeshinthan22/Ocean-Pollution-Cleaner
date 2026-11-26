
const express = require("express");
const bcrypt = require("bcrypt");
const db = require("../db");

const router = express.Router();

// REGISTER
router.post("/register", async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must have at least 8 characters"
      });
    }

    const hash = await bcrypt.hash(password, 12);

    await db.execute(
      `INSERT INTO users
       (username, email, password_hash)
       VALUES (?, ?, ?)`,
      [username, email, hash]
    );

    res.status(201).json({
      success: true,
      message: "Registration successful!"
    });

  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Username or email already exists"
      });
    }

    console.error(error);
    res.status(500).json({
      success: false,
      message: "Registration failed"
    });
  }
});

// LOGIN
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Enter username and password"
      });
    }

    const [users] = await db.execute(
      "SELECT * FROM users WHERE username = ?",
      [username]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid username or password"
      });
    }

    const user = users[0];

    const match = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!match) {
      return res.status(401).json({
        success: false,
        message: "Invalid username or password"
      });
    }

    await new Promise((resolve, reject) => {
      req.session.regenerate(error => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });

    req.session.user = {
      id: user.id,
      username: user.username
    };

    await new Promise((resolve, reject) => {
      req.session.save(error => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });

    res.json({
      success: true,
      message: "Login successful!",
      user: {
        id: user.id,
        username: user.username,
        email: user.email
      }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Login failed"
    });
  }
});

// CURRENT SESSION
router.get("/session", (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({
      success: false,
      message: "Not logged in"
    });
  }

  res.json({
    success: true,
    user: req.session.user
  });
});

// LOGOUT
router.post("/logout", (req, res) => {
  req.session.destroy(error => {
    if (error) {
      console.error("Logout failed:", error);
      return res.status(500).json({
        success: false,
        message: "Logout failed"
      });
    }

    res.clearCookie("ocean.sid", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production"
    });

    res.json({
      success: true,
      message: "Logged out"
    });
  });
});

module.exports = router;
