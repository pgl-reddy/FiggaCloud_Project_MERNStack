# PulseMap — Microservice & Incident Blast-Radius Tracker

## 1. Project Name and Description
**PulseMap** is a lightweight full-stack MERN application built for engineering and DevOps teams to unify microservice ownership, dependency mapping (blast-radius analysis), and incident tracking in one workspace. During an outage, engineers can immediately see who owns a service, which downstream services depend on it, and what active incidents exist.

## 2. Features and Functionality
- **Microservice Registry:** Register services with owner, environment (`prod`, `staging`, `dev`), repository URL, health status, and upstream dependencies (`dependsOn`).
- **Blast Radius Analysis:** Automatically computes downstream impacted services when an upstream service is degraded or down.
- **Incident Lifecycle & Auto-Status Sync:** Create `P1`/`P2`/`P3` incidents linked to a service, automatically update service health status, and resolve incidents cleanly.
- **Validation & Centralized Error Handling:** Schema and request validation returning structured `400`, `404`, `409` (duplicate service name), and `500` JSON responses.

## 3. Technologies Used
- **Database:** MongoDB + Mongoose
- **Backend:** Node.js, Express.js, CORS, dotenv
- **Frontend:** React.js (Vite)
- **AI Development Tool:** CodeZero (`frigga.code0`) VS Code Extension

## 4. Application Architecture
```text
FriggaCloud/
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── config/db.js             # MongoDB connection
│       ├── models/
│       │   ├── Service.js           # Service registry + dependencies schema
│       │   └── Incident.js          # Incident tracking schema
│       ├── middleware/
│       │   └── errorHandler.js      # Centralized AppError + Mongoose error handling
│       ├── routes/                  # REST API routes (Block 2)
│       ├── app.js                   # Express app & /api/health
│       └── server.js                # Server entry point
└── frontend/
    ├── index.html
    ├── vite.config.js               # Proxy /api -> http://localhost:5000
    └── src/
        ├── main.jsx
        └── App.jsx                  # React dashboard (Block 3)
```

## 5. Setup and Installation Instructions
1. Ensure **Node.js (v18+)** and **MongoDB** are installed and running locally (or provide a MongoDB Atlas URI).
2. Configure environment variables:
   ```bash
   cd backend
   cp .env.example .env
   ```
3. Install dependencies:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```

## 6. Instructions to Run the Application
1. Start the backend API:
   ```bash
   cd backend
   npm run dev
   ```
2. Start the frontend dev server (in a separate terminal):
   ```bash
   cd frontend
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser (API health check: `http://localhost:5000/api/health`).

## 7. Screenshots or Short Demonstration
> TODO: Add 2–3 screenshots before final submission:
> - PulseMap dashboard showing services, open incident, and blast radius
> - CodeZero (`frigga.code0`) Code Graph view of the repository

## 8. AI Development Experience (CodeZero / Code0)
> TODO: Summarize how you used CodeZero in VS Code (e.g., repository indexing, Planned/Normal chat modes, Code Graph inspection, and specialist reviewers) and how you independently validated generated code.

## 9. Specific Tasks Using CodeZero (3–5 Activities)
1. **Task 1 – Architecture & Repository Context:** *(Document how CodeZero helped, what you verified, and the outcome.)*
2. **Task 2 – Backend API & Blast Radius Endpoint:** *(Document how CodeZero helped, what you verified, and the outcome.)*
3. **Task 3 – React Dashboard & Error Handling:** *(Document how CodeZero helped, what you verified, and the outcome.)*
4. **Task 4 – Testing & Bug/Security Review:** *(Document how CodeZero helped, what you verified, and the outcome.)*

## Known Limitations
- *(Document known limitations after Block 4 testing, e.g., single-workspace scope without user authentication/RBAC yet.)*
