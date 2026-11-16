
"use strict";

// ==========================================
// OCEAN POLLUTION CLEANER - SERVER.JS
// Login + Register + MySQL + Fish API
// Score Saving + Leaderboard
// ==========================================

// Load Environment Variables
require("dotenv").config();

// Import Packages
const express = require("express");
const cors = require("cors");
const path = require("path");

// Database Connection
const db = require("./db");

// Login and Register Routes
const authRoutes = require("./routes/authRoutes");

// Create Express Application
const app = express();

// Server Port
const PORT = Number(process.env.PORT) || 3002;

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(cors());

app.use(express.json());

app.use(
  express.urlencoded({
    extended: true
  })
);

// ==========================================
// FISH API INTEGRATION
// ==========================================

// Connect Fish API route
require("./fish-api-route")(app);

// ==========================================
// FRONTEND STATIC FILES
// ==========================================

app.use(
  express.static(
    path.join(__dirname, "public")
  )
);

// ==========================================
// MAIN PAGE - LOGIN
// ==========================================

app.get("/", (req, res) => {

  res.redirect("/login.html");

});

// ==========================================
// DATABASE CONNECTION TEST
// ==========================================

app.get("/api/test-db", async (req, res) => {

  try {

    const [rows] = await db.query(
      "SELECT DATABASE() AS db"
    );

    res.json({
      success: true,
      message: "MySQL Connected Successfully!",
      database: rows[0].db
    });

  } catch (error) {

    console.error(
      "Database Error:",
      error.message
    );

    res.status(500).json({
      success: false,
      message: "Database Connection Failed!"
    });

  }

});

// ==========================================
// THREE.JS STATIC FILES
// ==========================================

app.use(
  "/vendor/three",
  express.static(
    path.join(
      __dirname,
      "node_modules",
      "three"
    )
  )
);

// ==========================================
// LOGIN + REGISTER ROUTES
// ==========================================

app.use("/api", authRoutes);

// ==========================================
// SAVE GAME SCORE TO MYSQL
// ==========================================

app.post("/api/scores", async (req, res) => {

  try {

    const {
      name,
      score,
      treasure_box
    } = req.body;

    // Validate input
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 100 ||
      !Number.isInteger(score) ||
      score < 0 ||
      !Number.isInteger(treasure_box) ||
      treasure_box < 0
    ) {

      return res.status(400).json({
        success: false,
        message: "Invalid game score data"
      });

    }

    // Insert into existing scores table
    const sql = `
      INSERT INTO scores
      (name, score, treasure_box)
      VALUES (?, ?, ?)
    `;

    const [result] = await db.query(
      sql,
      [
        name.trim(),
        score,
        treasure_box
      ]
    );

    console.log(
      "Game Score Saved:",
      name,
      score,
      treasure_box
    );

    res.status(201).json({
      success: true,
      message: "Game score saved successfully!",
      id: result.insertId,
      name: name.trim(),
      score: score,
      treasure_box: treasure_box
    });

  } catch (error) {

    console.error(
      "Score Saving Error:",
      error.message
    );

    res.status(500).json({
      success: false,
      message: "Failed to save game score"
    });

  }

});

// ==========================================
// GET ALL GAME SCORES
// ==========================================

app.get("/api/scores", async (req, res) => {

  try {

    const [rows] = await db.query(`
      SELECT
        id,
        name,
        score,
        treasure_box
      FROM scores
      ORDER BY score DESC, id ASC
    `);

    res.json({
      success: true,
      total: rows.length,
      scores: rows
    });

  } catch (error) {

    console.error(
      "Get Scores Error:",
      error.message
    );

    res.status(500).json({
      success: false,
      message: "Failed to get scores"
    });

  }

});

// ==========================================
// TOP 10 LEADERBOARD
// ==========================================

app.get("/api/leaderboard", async (req, res) => {

  try {

    const [rows] = await db.query(`
      SELECT
        name,
        MAX(score) AS score
      FROM scores
      GROUP BY name
      ORDER BY score DESC
      LIMIT 10
    `);

    res.json({
      success: true,
      leaderboard: rows
    });

  } catch (error) {

    console.error(
      "Leaderboard Error:",
      error.message
    );

    res.status(500).json({
      success: false,
      message: "Failed to load leaderboard"
    });

  }

});

// ==========================================
// SERVER HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {

  res.json({
    success: true,
    message: "Ocean Game Server is running",
    port: PORT
  });

});

// ==========================================
// 404 ERROR HANDLER
// ==========================================

app.use((req, res) => {

  res.status(404).json({
    success: false,
    message: "Route not found",
    path: req.originalUrl
  });

});

// ==========================================
// START SERVER
// ==========================================

const server = app.listen(PORT, () => {

  console.log("");
  console.log("====================================");
  console.log("  OCEAN POLLUTION CLEANER SERVER");
  console.log("====================================");

  console.log(
    `Server: http://localhost:${PORT}`
  );

  console.log(
    `Login: http://localhost:${PORT}/login.html`
  );

  console.log(
    `Game: http://localhost:${PORT}/game.html`
  );

  console.log(
    `Fish API: http://localhost:${PORT}/api/fish-puzzle`
  );

  console.log(
    `Database: http://localhost:${PORT}/api/test-db`
  );

  console.log(
    `Save Score: POST http://localhost:${PORT}/api/scores`
  );

  console.log(
    `All Scores: http://localhost:${PORT}/api/scores`
  );

  console.log(
    `Leaderboard: http://localhost:${PORT}/api/leaderboard`
  );

  console.log(
    `Health: http://localhost:${PORT}/api/health`
  );

  console.log("====================================");
  console.log("");

});

// ==========================================
// SERVER ERROR HANDLING
// ==========================================

server.on("error", (error) => {

  if (error.code === "EADDRINUSE") {

    console.error(
      `Port ${PORT} is already in use!`
    );

    console.error(
      "Stop the previous server and try again."
    );

  } else {

    console.error(
      "Server Error:",
      error.message
    );

  }

  process.exit(1);

});
