# Task 1: Simple E-commerce Store — ShopEasy

**CodeAlpha Full Stack Development Internship**
**Student:** ABIN KUMAR M | **Student ID:** CA/DF1/461246 | **Batch:** 10 Dec 2026 – 10 Jan 2027

## Features
- User register & login (passwords hashed with Node crypto)
- Product listing with search and category filter
- Product details (price, stock, description)
- Shopping cart (add / remove, total calculation)
- Checkout with delivery address and order placement
- Stock reduces after order
- My Orders history

## Tech Stack
- **Frontend:** HTML, CSS, JavaScript (in `public/index.html`)
- **Backend:** Node.js + Express (`server.js`)
- **Database:** JSON file (`db.json`, created automatically on first run — no database account needed)
- **Auth:** Register/login with hashed passwords (Node built-in `crypto` scrypt) + token sessions
- **APIs:** REST APIs — GET /api/products, GET /api/products/:id, POST /api/register, POST /api/login, GET/POST /api/cart, DELETE /api/cart/:id, POST/GET /api/orders

## How to Run
```bash
npm install
npm start
```
Then open http://localhost:3001 in your browser.
Register a new account, then use the app. (To reset all data, delete `db.json` and restart.)

## Screenshots
<!-- Add screenshots here before submission: home page, main feature page -->
![Screenshot placeholder](screenshots/home.png)

## Project Structure
```
task1-ecommerce/
├── server.js        # Express backend + REST APIs
├── package.json
├── db.json          # auto-created JSON database
└── public/
    └── index.html   # frontend UI
```
