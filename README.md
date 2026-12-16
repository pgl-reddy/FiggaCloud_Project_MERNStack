# PulseMap — Microservice & Incident Blast-Radius Tracker

## 1. Project Name and Description
**PulseMap** is a lightweight full-stack MERN application built for engineering and DevOps teams to unify microservice ownership, dependency mapping (blast-radius analysis), and incident tracking in one workspace. During a production outage, engineers can immediately see who owns a service, which direct and transitive downstream services are impacted, and what active incidents exist.

## 2. Features and Functionality
- **Microservice Registry:** Register services with owner, environment (`prod`, `staging`, `dev`), optional Git repository URL, upstream dependencies (`dependsOn`), and search/filter controls.
- **Blast Radius Analysis (`GET /api/services/:id/blast-radius`):** Traverses reverse dependencies using BFS with cycle detection to identify direct (1-hop) and transitive (2+ hop) downstream services impacted if a target service degrades or fails.
- **Incident Lifecycle & Auto-Status Sync:** Log `P1`/`P2`/`P3` incidents against a service, transition status (`open` → `investigating` → `resolved`), and automatically synchronize parent service health (`P1` → `down`, `P2`/`P3` → `degraded`, all resolved → `healthy`).
- **One-Click Sample Cloud Topology (`POST /api/seed`):** Quickly populates 5 interconnected services (`postgres-primary`, `redis-session-store`, `auth-service`, `billing-worker`, `api-gateway`) and 1 sample `P1` incident when the database is empty.
- **Validation & Centralized Error Handling:** Input validation and Mongoose error mapping returning consistent `400`, `404`, `409` (duplicate service name), and `500` JSON responses plus inline UI validation alerts.

## 3. Technologies Used
- **Database:** MongoDB + Mongoose
- **Backend:** Node.js (`v20+`), Express.js, CORS, dotenv, `node --test`
- **Frontend:** React.js (`v18`), Vite
- **AI Development Tool:** CodeZero (`frigga.code0`) VS Code Extension

## 4. Application Architecture
```text
FriggaCloud/
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── config/db.js               # MongoDB connection helper
│   │   ├── models/
│   │   │   ├── Service.js             # Microservice registry + dependency refs
│   │   │   └── Incident.js            # Incident schema + severity/status enums
│   │   ├── middleware/
│   │   │   ├── errorHandler.js        # AppError, 404, Mongoose 400/409/500 handler
│   │   │   └── validate.js            # Request payload & ObjectId validation
│   │   ├── routes/
│   │   │   ├── services.js            # /api/services CRUD + /:id/blast-radius
│   │   │   ├── incidents.js           # /api/incidents CRUD + auto health sync
│   │   │   └── seed.js                # /api/seed sample topology loader
│   │   ├── utils/blastRadius.js       # BFS blast-radius + cycle detection + status sync
│   │   ├── app.js                     # Express app + /api/health
│   │   └── server.js                  # Server bootstrap
│   └── tests/pulsemap.test.js         # Unit tests via node --test
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js                 # Proxies /api -> http://localhost:5000
    └── src/
        ├── api.js                     # Fetch wrapper & API error normalization
        ├── styles.css                 # Responsive dark DevOps dashboard theme
        ├── main.jsx
        ├── App.jsx
        └── components/
            ├── KpiBar.jsx
            ├── ServicePanel.jsx
            ├── BlastRadiusCard.jsx
            └── IncidentPanel.jsx
```

## 5. Setup and Installation Instructions
1. Ensure **Node.js (v18+)** and **MongoDB** are installed and running locally (default URI: `mongodb://127.0.0.1:27017/pulsemap`).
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
1. Run backend unit tests:
   ```bash
   cd backend
   npm test
   ```
2. Start the backend API server:
   ```bash
   cd backend
   npm run dev
   ```
   Verify health at `http://localhost:5000/api/health`.
3. Start the frontend dev server (in a second terminal):
   ```bash
   cd frontend
   npm run dev
   ```
4. Open `http://localhost:5173` in your browser and click **Load Sample Cloud Topology** (or register your own services).

## 7. Screenshots or Short Demonstration
> TODO before submitting:
> - Add screenshot of the running PulseMap dashboard (`http://localhost:5173`) showing the Service Registry, Blast Radius Inspector, and Incident Log.
> - Add screenshot of the **CodeZero: Graph** view in VS Code.

## 8. AI Development Experience (CodeZero / Code0)
> TODO: Replace with your real experience after inspecting/reviewing the repo in CodeZero (`frigga.code0`) in VS Code (e.g., signing into Frigga, indexing the Git repository, opening Code Graph / Git Tree, and running CodeZero Chat reviews with OpenRouter or Claude Code).

## 9. Specific Tasks Using CodeZero (3–5 Activities)
> TODO: Complete these 3–4 quick checks in CodeZero (`frigga.code0`) and write down what you actually observed for each:
1. **Task 1 – Repository Indexing & Code Graph Inspection:** *(How CodeZero helped visualize `backend/src/` and `frontend/src/` dependencies, what you verified against the actual files, and the outcome.)*
2. **Task 2 – Blast Radius Edge-Case Review (Bug Hunter / Chat):** *(How CodeZero reviewed `backend/src/utils/blastRadius.js` for cyclic graphs/diamond DAGs, what you verified via `npm test`, and the outcome.)*
3. **Task 3 – API & Validation Security Check (Security Reviewer / Chat):** *(How CodeZero checked `backend/src/middleware/validate.js` and `errorHandler.js`, what you verified with invalid requests, and the outcome.)*
4. **Task 4 – Git Tree & Commit Verification:** *(How CodeZero's visual Git Tree helped inspect commits before pushing to GitHub.)*

## Known Limitations
- Single-workspace scope without user authentication or role-based access control (RBAC).
- Blast radius traversal runs in memory over all registered services per query, which assumes small-to-medium service catalogs.
- Automated tests currently cover core blast-radius, status-sync, validation, and error-handler logic via `node --test` without a live MongoDB integration test harness.
