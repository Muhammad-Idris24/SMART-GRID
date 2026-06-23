# GridGuard Metaverse Crisis Lab

GridGuard is a 3D smart-grid crisis simulator built for the IEEE Metaverse Grand Challenge and suitable for an Electrical/Electronic Engineering degree-program lab. A learner acts as a grid operator during transformer failures, renewable drops, overload cascades, and critical-load emergencies.

The goal is not just to look impressive. The prototype connects operator decisions to power-system concepts: stability, reserve margin, protection relays, renewable variability, demand-side management, and critical-infrastructure ethics.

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

## What Makes It Stand Out

- Immersive low-poly 3D smart-city grid with animated power-flow pulses.
- Real-time simulation loop for generation, demand, feeder loading, outages, frequency, and cascading failure risk.
- Crisis scenarios: transformer failure, solar drop, demand spike, line overload, and hospital priority drill.
- Operator actions: dispatch backup generation, open/close feeders, shed/restore loads, and prioritize hospital service.
- Rule-based AI guidance that recommends context-aware interventions.
- EEE learning layer mapping live events to degree-level concepts.
- Decision quality scoring for resilience, efficiency, learning gain, hospital service, outage, and blackout exposure.
- Presenter demo mode for a 5-7 minute competition walkthrough.
- Single-process deployment with REST + Server-Sent Events API.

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
  lib/              learning and scoring presentation helpers
  store/            Zustand simulation state bridge
server/
  index.js          single-process API and static server
  simulation/       grid model, engine, scenarios, scoring, AI advisor
test/
  simulation.test.js
client/             production build output
```

## Suggested 5-7 Minute Demo Flow

1. Show the stable city and explain the EEE learning outcomes.
2. Trigger transformer failure.
3. Observe frequency, outage, feeder color changes, and AI guidance.
4. Dispatch backup generation.
5. Prioritize hospital service and explain critical-load ethics.
6. Shed industrial load to prevent uncontrolled blackout.
7. Debrief the decision quality and learning gain metrics.
