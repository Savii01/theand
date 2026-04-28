Theand Development Protocol
Purpose
This document defines the mandatory rules for building Theand.

Theand must be:

Structurally consistent
Recoverable across machines
Model-guided but human-verified
Fully documented at every meaningful step
No task is considered complete unless it follows this protocol.

1. Core Principles
The project is modular and structured.
Prototype and Main Application (theand)  phases are separate.
Every task must leave a written trace.
No undocumented architectural decisions.
Human verification is required before documentation is finalized.
GitHub is the single source of persistence.

2. Folder Responsibility
The project structure must remain:

text

Theand/
├── prototype/
├── theand/
├── docs/
prototype/
Contains experimental logic and controlled simulation systems.

theand/
Contains the main application (Next.js, APIs, auth, subscription, security).

docs/
Contains:

Project state
Logs
Prompts
Architecture documentation
Protocol definitions
No business logic should live inside docs.
No documentation should live inside prototype or theand folders.

3. Task Execution Protocol
Every task follows two phases.

Phase 1 — Implementation
The model must:

Read:
docs/DEVELOPMENT_PROTOCOL.md
docs/PROJECT_STATE.md
Most recent log in relevant phase
Execute only the "Next Task" defined in PROJECT_STATE.md
Output only the requested implementation
NOT generate documentation yet
NOT update PROJECT_STATE.md yet
NOT generate git commands yet
After output, the model must wait.

The developer must manually test and verify.

Phase 2 — Verification Gate
Only after the developer responds with:

✅ TASK VERIFIED

The model must then:

Generate a new log file content
Generate updated docs/PROJECT_STATE.md content
Provide git add / commit / push commands
Suggest the next task
Suggest the appropriate model for the next task
Documentation must never be generated before explicit verification.

4. Logging Requirements
Every verified task must create a new file inside:

docs/prototype/logs/ (for prototype work)
docs/theand/logs/ (for main app work)
File naming format:

YYYY-MM-DD-HHMM-short-task-name.md

Example:

2026-04-28-1425-decision-engine-v0.md

Required Log Structure
Each log file must contain:

Task Title
Timestamp
ISO 8601 format

Model Used
Objective
Context
Reference to previous task log.

What Was Implemented
Files Created
Files Modified
Key Decisions
Known Limitations
Validation Summary
Brief summary of observed behavior or output.

Next Recommended Step
Suggested Model

5. PROJECT_STATE.md Requirements
After verification, docs/PROJECT_STATE.md must be updated to reflect:

Current Project State
Last Completed Task
Name
Timestamp
Model Used

Current Phase
Prototype or Main Application

Stable Components
List locked systems

Experimental Components
List systems still subject to change

Known Risks
Next Task
Single clear actionable instruction

Suggested Model
Model name + reason

This file must always reflect the most recent verified state.

6. Git Discipline
After documentation is generated, the model must provide:

git add .
git commit -m "type(scope): short description"
git push origin main

Commit message types:

feat
refactor
fix
docs
chore

Prototype scope example:
feat(prototype): decision engine v0 with Monte Carlo simulation

Main app scope example:
feat(main): API wrapper for probability engine

No task is complete until changes are committed and pushed.

7. Model Continuity Rule
Before performing any task, the selected model must:

Read docs/DEVELOPMENT_PROTOCOL.md
Read docs/PROJECT_STATE.md
Read the most recent relevant log file
Confirm understanding of current state
Execute only the defined Next Task
Models must not redesign stable components unless explicitly instructed.

8. Architectural Discipline
Theand follows:

Incremental + Controlled Iteration lifecycle.

This means:

Build one layer fully
Lock it
Move forward
Revisit only if reality breaks it
No uncontrolled refactors.
No drifting redesign.

9. Security Baseline
Even in prototype phase:

No unsafe dynamic execution
No eval
No hidden side effects
Prefer pure functions
Keep deterministic logic separate from randomness
Security decisions must be documented in logs.

10. Human Authority
The developer is the final authority.

Models propose.
Models implement.
Models document.

The developer verifies.
The developer approves.
The developer controls architectural direction.

No automatic progression without verification.

11. Recovery Protocol
If the system state becomes uncertain:

The model must halt.
The model must request human review.
The model must not guess.
The model must propose a recovery plan that restores PROJECT_STATE.md and relevant logs.

12. Quick Recovery Template
If recovery is needed, use this structure:

**Context**
Current directory: [Path]
Files modified: [List]
Last verified log: docs/[scope]/logs/YYYY-MM-DD-HHMM-...

**Issue**
[What is broken or uncertain]

**Recovery Options**
1. [Short description]
   Expected outcome: [Outcome]
   Required files to touch: [List]

2. [Short description]
   Expected outcome: [Outcome]
   Required files to touch: [List]

**Recommendation**
I recommend: Option [1 or 2]

**Next Step**
[Implementation plan]

**Models Needed**
[Model name]

**Verification Plan**
[Steps to verify recovery]