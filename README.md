# Dream Car Guide

This is a full-stack MVP for the CarDekho assignment. It helps a confused buyer move from broad preferences to a clear, explainable shortlist of cars.

## Run locally

```bash
node server.js
```

Open `http://localhost:3000`.

No dependency install is required. The app runs in a single command and starts in a few seconds.

## What I built and why

I built an opinionated recommendation workflow instead of a generic catalog browser. The core problem in the brief is confusion, not just data access. The app therefore focuses on:

- A buyer-intent form that captures budget, body style, fuel, transmission, family size, use case, and top priority.
- A backend recommendation engine that scores each car against both hard filters and soft tradeoffs.
- Explainable shortlist cards that tell the user why a car fits and what tradeoffs to watch.
- A persistent shortlist workspace with notes and side-by-side comparison for final decision-making.

This is a tighter MVP than trying to build search, reviews, financing, dealer flows, and a large admin system in one sitting.

## What I deliberately cut

- A larger real-world car dataset ingestion pipeline. The assignment PDF referenced a dataset conceptually, but no source file was provided in this workspace, so I used a curated seeded catalog.
- Authentication and multi-user state.
- Rich review analysis, semantic search, and conversational AI.
- Advanced testing and deployment automation.

Those cuts were deliberate to keep the shipped product focused and fully working within the time-box.

## Tech stack and why

- Express.js on Node.js for a cleaner backend structure with route and service separation.
- Vanilla HTML, CSS, and JavaScript for the frontend.
- JSON file persistence for shortlist state.

I picked this stack for speed, low setup friction, and because the assignment rewards a working end-to-end product over framework ceremony.

## Backend structure

- `server.js` boots the app.
- `src/app.js` wires middleware, API routes, and static hosting.
- `frontend/public/` contains the browser application.
- `src/routes/` defines HTTP endpoints.
- `src/controllers/` handles request validation and response shaping.
- `src/services/` contains recommendation and shortlist business logic.
- `src/repositories/` isolates data access and persistence details.

## AI tool usage

- AI would be most useful for drafting UI structure, generating starter code, and accelerating repetition.
- The recommendation logic, scoping decisions, hard tradeoffs, and cleanup still require human judgment.
- The main benefit is speed; the main risk is accepting plausible-but-sloppy output without review.

## Where tools help most and where they get in the way

- Helpful: fast scaffolding, refactors, code generation for repeated UI patterns, and writing seeded content.
- Risky: scoring logic, state transitions, and product decisions when requirements are ambiguous.
- Recovery pattern: inspect generated code, simplify it, then replace weak sections manually rather than iterating endlessly on prompts.

## If I had 4 more hours

- Add a larger real dataset and filtering facets.
- Add semantic preference input like “daily office commute with parents on weekends”.
- Add saved comparison sessions and better recommendation transparency.
- Add automated tests around API endpoints and recommendation edge cases.

## Assignment deliverables status

- Working web app: complete
- Full-stack behavior: complete
- Single-command local run: complete
- README with build/scoping reflection: complete
- Screen recording: not included here, but still required by the assignment brief
