require("dotenv").config();

const express = require("express");
const cors = require("cors");
const session = require("express-session");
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

// Start the server on the port from .env, or default to 3000
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
