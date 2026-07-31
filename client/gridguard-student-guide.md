# GridGuard 3D Smart Grid Crisis Lab - Student Guide

## Purpose

GridGuard is an interactive 3D learning lab for electrical and electronic engineering students. You act as a distribution-grid operator, diagnose faults, make operating decisions, and submit a short academic report before moving to the next task.

The goal is not to memorize facts. The goal is to make a decision, observe the system response, and defend your action using engineering evidence.

## How To Play

1. Open the simulator and read the current task on the right panel.
2. Select nodes and glowing feeders in the 3D city to inspect live telemetry.
3. Press **Start Task** when you are ready.
4. Use operator actions such as backup dispatch, hospital priority, load shedding, or feeder switching.
5. Watch frequency, stability, outage, hospital service, renewable share, and carbon intensity.
6. Write the academic report in the panel using evidence from the simulator.
7. Submit the report to download your task evidence, then move to the next task.

## Controls

- Orbit the 3D view: drag the scene.
- Zoom: mouse wheel or trackpad.
- Inspect asset: click a node or transmission line.
- Activate Backup: starts standby generation when reserve margin is unsafe.
- Prioritize Hospital: raises hospital priority during constrained supply.
- Shed Load: temporarily reduces non-critical demand to prevent wider outage.
- Open/Close Line: switches feeders to change network topology.
- Reset Grid: returns the simulation to the baseline condition.

## Lab Sequence

### Task 1: Map the Stable Grid

Learning outcome: identify generation, demand, reserve margin, critical load, and feeder loading before a fault.

Minimum evidence:
- Frequency near 60 Hz.
- Hospital service percentage.
- At least one selected node or line.
- A short baseline risk statement.

### Task 2: Recover from Transformer Failure

Learning outcome: apply critical-load priority and backup dispatch after a transformer fault.

Minimum evidence:
- Failed or stressed feeder condition.
- Backup generator status.
- Hospital service above the target.
- Trade-off between non-critical load and life-safety load.

### Task 3: Manage Renewable Drop

Learning outcome: explain how renewable variability affects reserve margin, carbon intensity, and operating decisions.

Minimum evidence:
- Solar or renewable share change.
- Frequency response.
- Whether backup generation was needed.
- Reliability versus sustainability trade-off.

### Task 4: Prevent a Cascading Blackout

Learning outcome: use controlled load shedding and feeder control to prevent cascading failure.

Minimum evidence:
- Overloaded line condition.
- Action taken before uncontrolled failure spreads.
- Failed feeder count.
- Hospital service after intervention.

## Academic Report Structure

Use this structure for every task:

1. **Diagnosis:** What happened in the grid?
2. **Evidence:** Which metrics or inspected assets support your diagnosis?
3. **Action:** What did you do as the operator?
4. **Trade-off:** What did your action protect, and what did it sacrifice?
5. **Reflection:** What does this teach about smart-grid operation?

Reports should be at least 80 words and should mention actual simulator evidence such as MW demand served, frequency, hospital service, outage, failed feeders, renewable share, or carbon intensity.

## Competency Passport

The simulator includes a competency passport that rewards progress through the lab sequence. A badge is earned only after the learner completes the operational objective and submits a written report with enough evidence.

Badges represent practical EEE competencies:

- Badge 1: baseline grid mapping and telemetry inspection.
- Badge 2: transformer-fault response and critical-load protection.
- Badge 3: renewable-variability management and sustainability trade-offs.
- Badge 4: cascade-prevention strategy using controlled intervention.

The lab score is not a substitute for the academic report. It is a quick progress signal that combines submitted tasks with live system stability.

## Assessment Rubric

- 30% Operational success: stabilizes the grid and protects critical load.
- 25% Engineering evidence: uses simulator metrics accurately.
- 20% Quality of decision: explains trade-offs, not just button clicks.
- 15% Academic communication: clear report with correct terminology.
- 10% Reflection: connects the task to real smart-grid practice.

## Instructor Notes

Suggested delivery for a 50-60 minute EEE lab:

- 5 minutes: introduce smart-grid crisis operations.
- 10 minutes: Task 1 baseline mapping.
- 10 minutes: Task 2 transformer failure.
- 10 minutes: Task 3 renewable variability.
- 10 minutes: Task 4 cascade prevention.
- 5 minutes: compare student reports and discuss trade-offs.

For a 5-7 minute demo video, show Task 2 or Task 4 from start to report submission.
