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

// User login route
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body || {};

  // Check that both email and password are provided and are strings
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({
      message: "Please provide email and password.",
    });
  }

  // Remove extra spaces from email and convert it to lowercase
  const cleanedEmail = email.trim().toLowerCase();

  if (!cleanedEmail || !password) {
    return res.status(400).json({
      message: "Please provide email and password.",
    });
  }

  try {
    // Look up the user by email using a parameterized SQL query (synchronous)
    const user = db
      .prepare("SELECT id, name, email, password_hash FROM users WHERE email = ?")
      .get(cleanedEmail);

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    // Compare the entered password with the stored password hash
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid email or password.",
      });
    }

    // Regenerate the session ID before saving user data to prevent session fixation
    req.session.regenerate((error) => {
      if (error) {
        console.error("Session regeneration error:", error);
        return res.status(500).json({
          message: "Unable to create login session.",
        });
      }

      // Save the logged-in user's ID in the session
      req.session.userId = user.id;

      // Save the session explicitly before sending the response
      req.session.save((saveError) => {
        if (saveError) {
          console.error("Session save error:", saveError);
          return res.status(500).json({
            message: "Unable to save login session.",
          });
        }

        // Return safe user details (never password or password_hash)
        return res.status(200).json({
          message: "Login successful!",
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
          },
        });
      });
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      message: "Something went wrong during login.",
    });
  }
});

// Get current logged-in user route
app.get("/api/me", (req, res) => {
  // Check if a user ID is stored in the current session
  if (!req.session || !req.session.userId) {
    return res.status(401).json({
      message: "Not authenticated. Please login first.",
    });
  }

  try {
    // Fetch only safe user fields (never password_hash) using a parameterized query
    const user = db
      .prepare("SELECT id, name, email FROM users WHERE id = ?")
      .get(req.session.userId);

    // If the user no longer exists in the database, destroy the invalid session
    if (!user) {
      return req.session.destroy((destroyError) => {
        if (destroyError) {
          console.error("Session destroy error:", destroyError);
          return res.status(500).json({
            message: "Something went wrong while clearing invalid session.",
          });
        }

        res.clearCookie("connect.sid", {
          httpOnly: true,
          sameSite: "lax",
          secure: false,
        });

        return res.status(401).json({
          message: "Session is invalid. Please login again.",
        });
      });
    }

    return res.status(200).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Get current user error:", error);
    return res.status(500).json({
      message: "Something went wrong while fetching user details.",
    });
  }
});

// Logout user route
app.post("/api/logout", (req, res) => {
  // Destroy the current session on the server
  req.session.destroy((error) => {
    if (error) {
      console.error("Logout error:", error);
      return res.status(500).json({
        message: "Unable to log out. Please try again.",
      });
    }

    // Clear the session cookie using options matching our session middleware
    res.clearCookie("connect.sid", {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
    });

    return res.status(200).json({
      message: "Logged out successfully!",
    });
  });
});

// Add one or multiple tasks route
app.post("/api/tasks", (req, res) => {
  // Check if the user is logged in using the session
  if (!req.session || !req.session.userId) {
    return res.status(401).json({
      message: "Not authenticated. Please login first.",
    });
  }

  const body =
    req.body && typeof req.body === "object" && !Array.isArray(req.body)
      ? req.body
      : {};

  // Detect whether the request sends multiple tasks ({ tasks: [...] }) or a single task
  const isMultiple = body.tasks !== undefined;

  if (isMultiple && (!Array.isArray(body.tasks) || body.tasks.length === 0)) {
    return res.status(400).json({
      message: "Please provide at least one task in the tasks list.",
    });
  }

  // Put single or multiple tasks into one list so we can validate them the same way
  const rawTasks = isMultiple ? body.tasks : [body];
  const cleanedTasks = [];

  for (let i = 0; i < rawTasks.length; i++) {
    const item = rawTasks[i];

    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return res.status(400).json({
        message: "Each task must be an object with a title.",
      });
    }

    const { title, description } = item;

    // Validate that title is provided and is not empty
    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        message: isMultiple
          ? `Task ${i + 1} must have a non-empty title.`
          : "Please provide a task title.",
      });
    }

    // Validate description if it is provided
    if (
      description !== undefined &&
      description !== null &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        message: isMultiple
          ? `Task ${i + 1} description must be text.`
          : "Description must be text.",
      });
    }

    cleanedTasks.push({
      title: title.trim(),
      description: typeof description === "string" ? description.trim() : "",
    });
  }

  // Always get the task owner's ID from the session, never from req.body
  const userId = req.session.userId;

  try {
    const insertStmt = db.prepare(
      "INSERT INTO tasks (user_id, title, description) VALUES (?, ?, ?)"
    );
    const selectStmt = db.prepare(
      "SELECT id, user_id, title, description, status, created_at FROM tasks WHERE id = ?"
    );

    // Use a transaction so either all tasks are saved or none are saved if an error occurs
    const insertTasks = db.transaction((tasksList) => {
      const createdTasks = [];

      for (const task of tasksList) {
        // SQLite automatically sets status to 'Pending' and created_at to current time
        const result = insertStmt.run(userId, task.title, task.description);
        const createdTask = selectStmt.get(result.lastInsertRowid);
        createdTasks.push(createdTask);
      }

      return createdTasks;
    });

    const createdTasks = insertTasks(cleanedTasks);

    if (isMultiple) {
      return res.status(201).json({
        message: "Tasks added successfully!",
        tasks: createdTasks,
      });
    }

    return res.status(201).json({
      message: "Task added successfully!",
      task: createdTasks[0],
    });
  } catch (error) {
    console.error("Add task error:", error);
    return res.status(500).json({
      message: "Something went wrong while adding the task(s).",
    });
  }
});

// Start the server on the port from .env, or default to 3000
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
