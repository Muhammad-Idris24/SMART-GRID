# GridGuard 3D Smart Grid Crisis Lab

GridGuard is an interactive 3D learning platform for Electrical/Electronic Engineering students. A learner acts as a distribution-grid operator, receives an operational task, completes the task in a live smart-city simulation, writes an academic report, and unlocks the next lab activity.

The goal is action-driven learning. Students do not just read about stability, reserve margin, renewable variability, demand-side management, protection risk, and critical-infrastructure ethics; they make operating decisions and defend them with live simulator evidence.

## Demo URL

Vercel/static production mode runs the simulator fully in the browser. No backend server is required.

Local static-style production preview:

```powershell
npm.cmd install
npm.cmd run build
npm.cmd run preview
```

Open the preview URL printed by Vite.

Optional local Node API mode:

```powershell
npm.cmd install
npm.cmd run build
npm.cmd start
```

Open [http://localhost:4173](http://localhost:4173). To force the frontend to use the optional API/SSE runtime, open [http://localhost:4173/?runtime=server](http://localhost:4173/?runtime=server).

Development mode:

```powershell
npm.cmd start
npm.cmd run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Learning Platform Loop

1. Read the current engineering task.
2. Inspect the 3D grid and live telemetry.
3. Start the crisis scenario.
4. Operate the grid with backup dispatch, hospital priority, feeder switching, and load shedding.
5. Watch the system respond in real time.
6. Write an academic report using simulation evidence.
7. Submit the report and move to the next task.

The deployed app includes a student guide at `/gridguard-student-guide.md`, so the lab can be played without a presenter.

## What Makes It Stand Out

- Immersive low-poly 3D smart-city grid with animated glowing power-flow lines.
- Four task-based EEE labs: stable-grid mapping, transformer-failure recovery, renewable-drop response, and cascade prevention.
- Real-time simulation loop for generation, demand, feeder loading, outages, frequency, renewable share, carbon intensity, and cascading failure risk.
- Operator controls that create visible consequences rather than passive information screens.
- Academic report submission for every task, with downloadable markdown evidence.
- Rule-based mentor guidance that reacts to current grid state.
- Decision feedback for resilience, efficiency, learning gain, hospital service, outage, and blackout exposure.
- Browser-only production runtime for Vercel deployment, with optional local Node API runtime for deeper demos.

## Core Scripts

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd start
```

## API

- `GET /api/health` deployment health check
- `GET /api/state` current simulation snapshot
- `POST /api/action` apply operator action
- `POST /api/scenario` trigger scenario
- `POST /api/demo` start or stop presenter demo mode
- `GET /api/stream` live Server-Sent Events snapshots

## Deployment

### Vercel

This repo is Vercel-ready as a static Vite app. The deployed simulator runs entirely in the browser through `BrowserSimulationEngine`, so it does not need persistent Node processes, Server-Sent Events, or Vercel Functions.

1. Push the project to GitHub.
2. Import the repo into Vercel.
3. Use the included `vercel.json`.

Expected Vercel settings:

```text
Framework Preset: Vite
Install Command: npm ci
Build Command: npm run build
Output Directory: client
```

### Docker

```powershell
docker build -t gridguard .
docker run -p 4173:4173 gridguard
```

### Node Host

Use Node 20+ if you want the optional API runtime:

```powershell
npm ci
npm run build
npm start
```

Set `PORT` if your host assigns a dynamic port.

## Project Structure

```text
src/
  components/       React + Three.js scene and operator UI
  lib/              task flow, learning, and scoring helpers
  store/            Zustand simulation state bridge
server/
  index.js          single-process API and static server
  simulation/       grid model, engine, scenarios, scoring, AI advisor
test/
  simulation.test.js
client/             production build output
```

## Suggested 5-7 Minute Demo Flow

1. Open Task 2: Recover from Transformer Failure.
2. Start the task and let the transformer fault disturb the grid.
3. Inspect the failed or stressed feeder in the 3D scene.
4. Dispatch backup generation and prioritize the hospital.
5. Shed non-critical load if the system remains constrained.
6. Show hospital service, outage, and frequency recovering.
7. Submit the academic report and unlock the next task.
