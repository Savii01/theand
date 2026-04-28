# Theand — Startup Protocol

Welcome to Theand.

Theand is a structured decision simulation engine designed to model consumer purchase behavior using deterministic probability and controlled randomness.

This project follows a strict development protocol.
No task should begin without reading the required documents below.

---

## Mandatory Reading Order (Before Any Task)

1. Read: docs/DEVELOPMENT_PROTOCOL.md
2. Read: docs/PROJECT_STATE.md
3. Read the most recent log file inside:
   - docs/prototype/logs/
   OR
   - docs/main/logs/

Only after understanding the current state may work begin.

---

## Execution Rules

- Do not redesign stable components.
- Do not generate documentation before verification.
- Wait for ✅ TASK VERIFIED before creating logs.
- Every completed task must:
  - Create a log file
  - Update PROJECT_STATE.md
  - Provide git commit and push instructions

---

## Project Structure Overview

Theand/
├── prototype/   → Experimental engine logic
├── theand/      → Main application (Next.js, APIs, auth, subscription)
├── docs/        → Documentation, prompts, logs, and state

Prototype and Main Application are separate lifecycles.

---

## Development Lifecycle

Theand follows:

Incremental + Controlled Iteration

This means:

- Build one layer completely
- Lock it
- Move forward
- Only return if necessary

No uncontrolled refactoring.
No undocumented decisions.

---

## Human Authority

Models assist.
Models implement.
Models document.

The developer verifies.
The developer approves.
The developer controls direction.

If unsure about the next step, always refer to:
docs/PROJECT_STATE.md

End of Startup Protocol.