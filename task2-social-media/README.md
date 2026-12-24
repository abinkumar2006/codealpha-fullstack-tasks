# Task 2: Social Media Platform — ConnectHub

**CodeAlpha Full Stack Development Internship**
**Student:** ABIN KUMAR M | **Student ID:** CA/DF1/461246 | **Batch:** 10 Dec 2026 – 10 Jan 2027

## Features
- User register & login (passwords hashed)
- Profile with bio, followers / following count
- Create and delete posts
- Like / unlike posts
- Comment on posts
- Follow / unfollow other users
- Feed showing all posts, newest first

## Tech Stack
- **Frontend:** HTML, CSS, JavaScript (in `public/index.html`)
- **Backend:** Node.js + Express (`server.js`)
- **Database:** JSON file (`db.json`, created automatically on first run — no database account needed)
- **Auth:** Register/login with hashed passwords (Node built-in `crypto` scrypt) + token sessions
- **APIs:** REST APIs — POST /api/register, POST /api/login, GET/PUT /api/me, GET /api/users, POST /api/users/:id/follow, GET/POST /api/posts, DELETE /api/posts/:id, POST /api/posts/:id/like, POST /api/posts/:id/comments

## How to Run
```bash
npm install
npm start
```
Then open http://localhost:3002 in your browser.
Register a new account, then use the app. (To reset all data, delete `db.json` and restart.)

## Screenshots
<!-- Add screenshots here before submission: home page, main feature page -->
![Screenshot placeholder](screenshots/home.png)

## Project Structure
```
task2-social-media/
├── server.js        # Express backend + REST APIs
├── package.json
├── db.json          # auto-created JSON database
└── public/
    └── index.html   # frontend UI
```
