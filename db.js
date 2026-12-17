const path = require("path");
const Database = require("better-sqlite3");

// Build the path to student_tasks.db in the project root
const dbPath = path.join(__dirname, "student_tasks.db");

// Create or open the SQLite database connection
const db = new Database(dbPath);
console.log("Connected to the SQLite database.");

// Enable foreign key enforcement in SQLite
db.pragma("foreign_keys = ON");

// Create the users table if it does not already exist
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL
  );
`);

// Create the tasks table if it does not already exist
db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'Pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`);

console.log("Database tables setup complete.");

// Export the database connection so other files (like server.js) can use it
module.exports = db;
