# Campus Lost and Found Portal

A full-stack web application where campus users report lost or found items, search listings, submit claims and track recovery requests. Built for the Web Technology and Internet Programming individual project (Sai University, 2026–27).

**Live app:** https://campus-lost-found-g3m6.onrender.com/
**GitHub:** https://github.com/saijaynims/Campus-lost-found

## Tech stack
- Frontend: HTML5, CSS3, JavaScript ES6+ (ES modules, Fetch API, async/await)
- Backend: Node.js, Express.js (REST API, middleware)
- Database: MongoDB with Mongoose
- Auth: JWT + bcrypt password hashing
- Extras: multer (image upload), helmet, express-rate-limit
- Testing: Postman collection (`postman/`)

## Features
1. Home page with recent listings, keyword search, filters (type, category, location) and date sorting
2. Registration, login, logout, protected routes (JWT)
3. Report lost/found items with name, category, description, location, date and optional image
4. Claim management: submit a claim, owner/admin approves or rejects, item status updates
5. User dashboard: own listings (change status, delete), claims received, claims submitted
6. Admin dashboard: statistics, bar chart, manage all listings and claims
7. **Custom feature:** duplicate-item alert (shown on the report form while typing) plus date sorting

## Run locally
```bash
npm install
cp .env.example .env     # then edit MONGODB_URI and JWT_SECRET
npm run seed             # creates 3 users, 12 items, 1 claim
npm start                # http://localhost:3000
```
Seeded accounts: `admin@campus.test / admin123`, `asha@campus.test / password123`, `ravi@campus.test / password123`.

## Environment variables
| Name | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection string (local or Atlas) |
| `JWT_SECRET` | Long random string used to sign tokens |
| `PORT` | Optional, defaults to 3000 |

## API summary
| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | public |
| GET | `/api/auth/me` | user |
| GET | `/api/items` (`q, type, category, location, sort`) | public |
| GET | `/api/items/:id`, `/api/items/categories` | public |
| GET | `/api/items/mine`, `/api/items/duplicates` | user |
| POST | `/api/items` (multipart, optional image) | user |
| PUT / DELETE | `/api/items/:id` | owner or admin |
| POST | `/api/claims` | user |
| GET | `/api/claims/mine`, `/api/claims/received` | user |
| PATCH | `/api/claims/:id` (approve/reject) | item owner or admin |
| GET | `/api/admin/stats`, `/api/admin/items`, `/api/admin/claims` | admin |

## Postman testing
Import `postman/Campus_Lost_Found.postman_collection.json`, run `npm run seed`, then run the collection (21 requests, 30 assertions). Re-seed before re-running it.

## Deploy (Render + MongoDB Atlas)
1. Create a free MongoDB Atlas cluster, a database user, and allow network access `0.0.0.0/0`. Copy the connection string.
2. Push this repo to GitHub.
3. On Render create a **Web Service** from the repo: build `npm install`, start `npm start`.
4. Set `MONGODB_URI` and `JWT_SECRET` in Render's environment settings.
5. Seed the Atlas database once from your machine: set `MONGODB_URI` to the Atlas string in `.env`, run `npm run seed`.
6. Note: Render's free disk is ephemeral, so uploaded images disappear on redeploy (see report limitations).

## AI assistance disclosure
This project was developed with assistance from Claude (Anthropic) for code generation and report drafting. The author reviewed, ran and is responsible for the submitted work.
