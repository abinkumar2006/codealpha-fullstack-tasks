# Task 3: Project Management Tool — TaskBoard

**CodeAlpha Full Stack Development Internship**
**Student:** ABIN KUMAR M | **Student ID:** CA/DF1/461246 | **Batch:** 10 Dec 2026 – 10 Jan 2027

## Features
- User register & login (passwords hashed)
- Create / delete projects
- Add tasks with priority, assignee and due date
- Kanban board: To Do → In Progress → Done
- Move tasks between columns, delete tasks
- Dashboard stats (projects, tasks by status)

## Tech Stack
- **Frontend:** HTML, CSS, JavaScript (in `public/index.html`)
- **Backend:** Node.js + Express (`server.js`)
- **Database:** JSON file (`db.json`, created automatically on first run — no database account needed)
- **Auth:** Register/login with hashed passwords (Node built-in `crypto` scrypt) + token sessions
- **APIs:** REST APIs — POST /api/register, POST /api/login, GET/POST /api/projects, PUT/DELETE /api/projects/:id, GET/POST /api/projects/:id/tasks, PUT/DELETE /api/tasks/:id, GET /api/stats

## How to Run
```bash
npm install
npm start
```
Then open http://localhost:3003 in your browser.
Register a new account, then use the app. (To reset all data, delete `db.json` and restart.)

## Screenshots
<!-- Add screenshots here before submission: home page, main feature page -->
![Screenshot placeholder](screenshots/home.png)

## Project Structure
```
task3-project-management/
├── server.js        # Express backend + REST APIs
├── package.json
├── db.json          # auto-created JSON database
└── public/
    └── index.html   # frontend UI
```
