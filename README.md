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
FiggaCloud_Project_MERNStack/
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
1. Clone the repository:
   ```bash
   git clone https://github.com/pgl-reddy/FiggaCloud_Project_MERNStack.git
   cd FiggaCloud_Project_MERNStack
   ```
2. Ensure **Node.js (v18+)** and a **MongoDB** instance (local MongoDB or MongoDB Atlas) are available.
3. Configure backend environment variables from `backend/.env.example`:
   ```bash
   cd backend
   cp .env.example .env
   ```
   Update `MONGODB_URI` in `backend/.env` if using a custom local or Atlas connection string.
4. Install dependencies for both `backend/` and `frontend/`:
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
**PulseMap Dashboard** (Microservice Registry, KPI Summary, and Incident Log):
![PulseMap Dashboard](image.png)

**CodeZero Folder-Level Code Graph** in VS Code:
![CodeZero Folder Dependency Graph](image-1.png)

**CodeZero File-Level Module Graph** in VS Code:
![CodeZero File-Level Module Graph](image-2.png)

## 8. AI Development Experience (CodeZero / Code0)
During development, **CodeZero (`frigga.code0`)** was used inside VS Code to index the Git repository, visualize folder-level and file-level module dependencies via **Code Graph**, and review core backend logic and validation paths. Every suggestion and graph insight from CodeZero was independently checked against the actual source files, automated unit tests (`node --test`), and live API/UI workflows against MongoDB before committing changes.

## 9. Specific Tasks Using CodeZero (3–5 Activities)
1. **Task 1 – Repository Indexing & Code Graph Inspection**
   - **How CodeZero helped:** Indexed the repository and generated both folder-level (`backend/src`, `frontend/src`) and file-level dependency graphs (`server.js` → `app.js` → `routes` → `blastRadius.js`, and `App.jsx` → UI components), making cross-module relationships immediately visible.
   - **What was independently verified:** Checked the rendered graph edges directly against ES module `import` statements across `backend/src/` and `frontend/src/`.
   - **Final outcome:** Confirmed clean separation between Express routes, validation/error middleware, blast-radius utilities, and React components.

2. **Task 2 – Blast Radius Edge-Case Review (Bug Hunter / Chat)**
   - **How CodeZero helped:** Reviewed `backend/src/utils/blastRadius.js` to evaluate how `computeBlastRadius` handles diamond DAGs (shared dependencies) versus true circular dependencies.
   - **What was independently verified:** Executed `npm test` (`backend/tests/pulsemap.test.js`) covering linear chains, diamond graphs (`hasCycle: false`), cyclic graphs (`hasCycle: true`), and missing service IDs, plus live `GET /api/services/:id/blast-radius` queries.
   - **Final outcome:** Verified cycle-safe BFS traversal with DFS cycle detection and 7/7 passing unit tests.

3. **Task 3 – API Validation & Security Review (Security Reviewer / Chat)**
   - **How CodeZero helped:** Audited `backend/src/middleware/validate.js`, `backend/src/middleware/errorHandler.js`, and `backend/src/server.js` for input validation gaps, status-code consistency, and credential/env hygiene.
   - **What was independently verified:** Tested invalid inputs (empty fields, invalid URLs, self-dependencies) and duplicate service names (`409` conflict) against live API endpoints, and verified `git ls-tree` / `.gitignore` excluded `.env` and sensitive logs.
   - **Final outcome:** Confirmed structured `400`/`404`/`409`/`500` JSON responses render cleanly in the React UI and no secrets or `.env` files are tracked in Git.

## Known Limitations
- Single-workspace scope without user authentication or role-based access control (RBAC).
- Blast radius traversal runs in memory over all registered services per query, which assumes small-to-medium service catalogs.
- Automated tests currently cover core blast-radius, status-sync, validation, and error-handler logic via `node --test` without a live MongoDB integration test harness.
