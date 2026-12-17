require("dotenv").config();

const express = require("express");
const cors = require("cors");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const db = require("./db");

const app = express();

// Easily change this port if VS Code Live Server runs on a different port
const LIVE_SERVER_PORT = 5500;
const LIVE_SERVER_ORIGIN = `http://127.0.0.1:${LIVE_SERVER_PORT}`;

// 1. Middleware to parse incoming JSON request bodies
app.use(express.json());

// 2. Middleware to allow cross-origin requests and cookies from VS Code Live Server
app.use(
  cors({
    origin: LIVE_SERVER_ORIGIN,
    credentials: true,
  })
);

// 3. Middleware to manage user sessions with cookies
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
    },
  })
);

// Health-check route to confirm the backend server is running
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    message: "Backend server is running.",
  });
});

// User registration route
app.post("/api/register", async (req, res) => {
  const { name, email, password } = req.body || {};

  // Check that all required fields are present and are strings
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return res.status(400).json({
      message: "Please provide name, email, and password.",
    });
  }

  // Remove extra spaces from name and email, and normalize email to lowercase
  const cleanedName = name.trim();
  const cleanedEmail = email.trim().toLowerCase();

  if (!cleanedName || !cleanedEmail || !password) {
    return res.status(400).json({
      message: "Please provide name, email, and password.",
    });
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(cleanedEmail)) {
    return res.status(400).json({
      message: "Please enter a valid email address.",
    });
  }

  // Require a password of at least 8 characters
  if (password.length < 8) {
    return res.status(400).json({
      message: "Password must be at least 8 characters long.",
    });
  }

  try {
    // Check if the email is already registered (better-sqlite3 is synchronous)
    const existingUser = db
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(cleanedEmail);

    if (existingUser) {
      return res.status(409).json({
        message: "This email is already registered.",
      });
    }

    // Hash the password asynchronously before storing it
    const passwordHash = await bcrypt.hash(password, 10);

    // Insert the new user using a parameterized SQL query
    const result = db
      .prepare(
        "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)"
      )
      .run(cleanedName, cleanedEmail, passwordHash);

    return res.status(201).json({
      message: "Registration successful! Please login.",
      user: {
        id: result.lastInsertRowid,
        name: cleanedName,
        email: cleanedEmail,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);
    return res.status(500).json({
      message: "Something went wrong during registration.",
    });
  }
});

// Start the server on the port from .env, or default to 3000
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
