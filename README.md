# Student Task Manager

## 1. Project Overview

Student Task Manager is a beginner-friendly full-stack web application
that allows students to register, log in, and manage their personal
tasks through a dashboard.

**Project Status:** Planned -- Development in Progress.

## 2. Technology Stack

Area Technology

---

Frontend HTML, CSS, JavaScript
Backend Node.js, Express.js
Database SQLite, better-sqlite3
Authentication bcryptjs, express-session
Configuration dotenv
Cross-Origin Requests cors
Development Tools Antigravity, Git, GitHub

## 3. Planned Features

- User registration, login and logout.
- Protected dashboard.
- Add, view, edit and delete tasks.
- Mark tasks as pending or completed.
- Search and filter tasks.
- Dashboard summary with task counts.

## 4. Project Structure

```text
student-task-manager/
│
├── public/
│   ├── index.html
│   ├── dashboard.html
│   ├── style.css
│   ├── auth.js
│   └── dashboard.js
│
├── db.js
├── server.js
├── .env
├── .env.example
├── .gitignore
├── README.md
├── package.json
└── package-lock.json
```

## 5. Database Design

### Users Table

Column Description

---

id Primary Key
name User name
email User email
password_hash Hashed password

### Tasks Table

Column Description

---

id Primary Key
user_id Foreign Key referencing Users.id
title Task title
description Task details
status Pending or Completed
created_at Task creation date and time

**Relationship:** One user can have multiple tasks. Each task belongs to
one user.

Users must only access their own tasks. The backend will identify the
logged-in user through the session.

## 6. Application Workflow

1.  User opens the registration/login page.
2.  New users register with their details.
3.  The backend hashes the password and stores the user.
4.  The user logs in with their credentials.
5.  The backend verifies the password and creates a session.
6.  The user accesses the protected dashboard.
7.  The dashboard retrieves the user's tasks through APIs.
8.  The user manages tasks using CRUD operations.
9.  The user logs out and the session is destroyed.

## 7. Planned API Endpoints

Method Endpoint Purpose

---

POST `/api/register` Register a new user
POST `/api/login` Log in
POST `/api/logout` Log out
GET `/api/me` Check logged-in user
GET `/api/tasks` Retrieve personal tasks
POST `/api/tasks` Create a task
PUT `/api/tasks/:id` Update a task
DELETE `/api/tasks/:id` Delete a task

Task endpoints and user information endpoints will require
authentication where appropriate.

## 8. Environment Configuration

The project uses environment variables stored in `.env`.

```env
PORT=3000
SESSION_SECRET=your-private-secret
```

- `.env`: Stores private configuration.
- `.env.example`: Provides a sample configuration for other
  developers.
- `.gitignore`: Prevents private and generated files from being
  uploaded to GitHub.

**Important:** Never upload `.env` or private session secrets to GitHub.

## 9. Installation and Execution

### Step 1: Initialise Node.js

```bash
npm init -y
```

### Step 2: Install Dependencies

```bash
npm install express cors better-sqlite3 bcryptjs express-session dotenv
```

### Step 3: Start the Backend

```bash
node server.js
```

The backend will use port `3000` by default.

### Step 4: Open the Frontend

Open `public/index.html` using Live Server.

The Live Server port may differ between computers. Configure the actual
frontend origin correctly in the backend CORS settings.

The SQLite database file will be generated automatically by the
application.

## 10. Git and GitHub Workflow

Git will track project changes locally, while GitHub will host the
repository online.

Planned workflow:

1.  Initialise a Git repository.
2.  Create the main branch.
3.  Stage and commit project changes.
4.  Create a GitHub repository.
5.  Connect the local repository to GitHub.
6.  Push changes to GitHub.
7.  Create feature branches for new functionality.
8.  Raise Pull Requests and merge approved changes.

## 11. Development Phases

1.  Project setup and documentation.
2.  Database connection and table creation.
3.  Express server configuration.
4.  User registration and login.
5.  Session-based authentication.
6.  Task CRUD APIs.
7.  Frontend registration and login.
8.  Dashboard and task management.
9.  Search, filters and summary.
10. Testing, debugging and GitHub workflow.

## 12. Testing Checklist

- [ ] Register a new user.
- [ ] Prevent duplicate email registration.
- [ ] Log in with correct and incorrect passwords.
- [ ] Prevent unauthenticated dashboard access.
- [ ] Verify session persistence.
- [ ] Ensure users can access only their own tasks.
- [ ] Add, view, edit and delete tasks.
- [ ] Update task status.
- [ ] Test search and filters.
- [ ] Verify logout and session destruction.

## 13. Security Considerations

- Store hashed passwords, never plain-text passwords.
- Keep session secrets private.
- Validate user input on the backend.
- Protect task APIs with authentication.
- Verify task ownership on every task operation.
- Do not trust user IDs supplied by the frontend.

**Note:** This project is intended for learning and classroom practice.
Additional security and deployment measures are required before
production use.

---

**Prepared / Authorized / Copyright by Somya Barolia**
