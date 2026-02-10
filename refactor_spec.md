# Refactor Spec (Source of Truth)

## Purpose
This document defines the refactor scope and rules for the `codex/refactor-foundation` branch.
It is intentionally conservative: improve maintainability and safety without turning this project
into a heavyweight engineering setup.

## Project Goals (Do Not Drift)
- Keep the project lightweight, personal, and single-purpose.
- Preserve current user-facing behavior unless a change is explicitly approved.
- Prioritize high-leverage simplification over broad rewrites.
- Avoid large technology migrations during this refactor.

## Non-Goals
- Full TypeScript migration.
- Major CSS architecture migration (e.g., full CSS Modules rewrite).
- Enterprise-level CI/CD setup.
- Rebuilding the app architecture from scratch.

## Constraints
- Keep the current dev/prod split:
  - Local dev API behavior in `vite.config.js`.
  - Production API behavior in `netlify/functions/*`.
- Refactor only where impact is clear and effort is reasonable.
- No changes to card content or core product UX intent.

## Scope and Priorities

### P0 - Quality Gate Stabilization (Must)
1. Split lint configuration by runtime:
   - Browser/client files (`src/**/*`).
   - Node/serverless files (`netlify/**/*`, `vite.config.js`).
2. Make lint output actionable (remove false positives from env mismatch).
3. Ensure `npm run build` still passes.
4. Decide deploy gate policy:
   - Keep current: `npm run build`, or
   - Strict mode: `npm run lint && npm run build`.

### P1 - Scene Logic Extraction (Highest Leverage)
Extract stateful orchestration from `src/scene/Scene.jsx` into focused hooks.

Proposed files:
- `src/scene/useDeckSession.js`
  - Owns deck id lifecycle.
  - Owns create/draw/prefetch/shuffle behavior.
  - Owns exhausted-deck reset behavior.
  - Exposes small API to `Scene.jsx`.
- `src/scene/useSceneStateMachine.js` (or `useIntroFlow.js`)
  - Owns intro and phase transitions.
  - Makes transitions explicit and testable.
  - Reduces callback/effect coupling in `Scene.jsx`.

Outcome target:
- `Scene.jsx` focuses on 3D composition/render wiring, not business orchestration.

### P2 - App UI Decomposition (Medium-High Impact)
Extract large UI blocks from `src/App.jsx` into components while preserving behavior.

Proposed files:
- `src/components/AboutModal.jsx`
- `src/components/HistoryModal.jsx`
- `src/components/FooterNav.jsx`

Outcome target:
- `App.jsx` remains orchestration-focused.
- Modal and footer code become independently maintainable.

### P3 - Optional Minimal Safety Net (Only if time/energy permits)
- Add a very small set of tests for pure logic only:
  - `netlify/cards-logic.js` shuffle/draw invariants.
  - Optional: deck behavior edge cases.
- No mandatory full CI pipeline in this refactor.

## API/Behavior Contract (Must Preserve)
- Intro flow sequence remains functionally identical.
- Draw behavior remains functionally identical:
  - Click/space interaction.
  - Shuffle behavior.
  - Deck exhaustion handling.
- History behavior remains functionally identical:
  - Storage keys.
  - Persistence semantics.
  - Clear-history behavior.
- Netlify endpoints and route paths remain unchanged.

## Proposed Deliverables
1. Updated lint config and passing lint/build.
2. New scene hooks with `Scene.jsx` slimmed down.
3. Extracted App UI components with equivalent UX.
4. (Optional) minimal tests for pure logic.

## Definition of Done
- `npm run build` passes.
- `npm run lint` passes with agreed rule profile.
- Manual smoke test passes:
  - Intro open/slide/card transition.
  - Draw card with click and space.
  - Shuffle resets deck flow.
  - About and History modals open/close correctly.
  - History persists and clears correctly.
- No intentional UX regressions.

## Execution Plan (Step-by-Step)
1. Baseline check and capture current behavior.
2. Implement P0 (lint boundaries and cleanup).
3. Implement P1 (`useDeckSession` extraction).
4. Implement P1 (`useSceneStateMachine`/`useIntroFlow` extraction).
5. Implement P2 (`App.jsx` component extraction).
6. Run lint/build and manual smoke tests.
7. Optional P3 tests if still within budget.

## Change Control Rules
- If a proposed change increases complexity without clear payoff, do not merge it.
- If behavior changes, document it explicitly and request approval before finalizing.
- Keep commits small and reviewable by concern (lint, scene hooks, app components).

---

Temporary note: this file is a working refactor reference and can be deleted once the refactor is complete.
