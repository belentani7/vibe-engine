# Vibe Engine Polish — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Apply the Impeccable craft floor to the shipped Vibe Engine surface without replacing its identity.

**Architecture:** Preserve the Three.js galaxy and HUD; fix the HUD semantics, CSS craft-floor violations, reduced-motion behavior and static metadata. No new dependencies.

**Tech Stack:** TypeScript, Three.js, Vite, Vitest, Playwright, Impeccable detector.

**Spec:** `docs/superpowers/specs/2026-12-06-vibe-engine-polish-design.md`

## Global Constraints

- No visual-world replacement; the galaxy remains the authored moment.
- No new product claims and no new dependencies.
- Every control ≥ 44 px high on touch.
- `prefers-reduced-motion` scales motion; it does not merely hide CSS animations.

## Review Focus

- Space or Enter on a focused control must not also trigger the global pause shortcut.
- Reduced-motion users still get a usable, non-frozen scene.
- Long Spanish labels (`Sonido activo`, `Espacio`) must not overflow at 390 px.
- OG/manifest paths must resolve under both `/vibe-engine/` and the Vercel root.

---

### Task 1: HUD semantics and shortcuts

**Files:**
- Modify: `src/ui/hud.ts`

**Interfaces:**
- Produces: markup with `data-label`, `aria-keyshortcuts`, a `stat--brand` status item; no eyebrow.

- [x] **Step 1:** Replace the eyebrow block with nothing; move `BELENTANI` into `.hud__status`.
- [x] **Step 2:** Replace `01/02/03` with `S`, `Espacio`, `F`; add `aria-keyshortcuts`.
- [x] **Step 3:** Change the sound-on label to `Sonido activo`.
- [x] **Step 4:** Verify the HUD still queries every `data-label` and `data-action`.

### Task 2: Craft-floor CSS

**Files:**
- Modify: `src/styles.css`

**Interfaces:**
- Produces: solid title, 44 px controls, palette-aware browser surfaces, reduced-motion rules.

- [x] **Step 1:** Delete `.eyebrow`, `.eyebrow__dot` and `@keyframes pulse`.
- [x] **Step 2:** Remove the gradient clip; use `--ink` with weight contrast; cap display at 6rem.
- [x] **Step 3:** Add `min-height: 2.75rem` to `.btn`; raise `.hint` contrast.
- [x] **Step 4:** Add `::selection`, `caret-color`, `scrollbar-color`.
- [x] **Step 5:** Add landscape/mobile refinements; scope reduced motion to animations only.

### Task 3: Loop and keyboard

**Files:**
- Modify: `src/app/App.ts`

**Interfaces:**
- Produces: `reducedMotion` flag; motion-scaled galaxy/starfield updates; shortcut guard for `BUTTON|A`.

- [x] **Step 1:** Store `reducedMotion` from `matchMedia`.
- [x] **Step 2:** Scale `elapsed` and `delta` by `0.15` when reduced motion is on.
- [x] **Step 3:** Extend the keydown guard to buttons and links.
- [x] **Step 4:** Confirm Space on a focused button does not toggle pause twice.

### Task 4: Metadata, OG and manifest

**Files:**
- Modify: `index.html`
- Create: `public/og.png`, `public/icon.svg`, `public/manifest.webmanifest`

- [x] **Step 1:** Generate a 1200×630 OG crop from `docs/preview.png` with ffmpeg.
- [x] **Step 2:** Add canonical, OG/Twitter image, manifest link and JSON-LD.
- [x] **Step 3:** Add the manifest with `start_url: "./"` and the SVG icon.

### Task 5: Verify and ship

- [x] **Step 1:** `npm run typecheck && npm run test:run && npm run build`.
- [x] **Step 2:** Playwright at 1440/834/390: no overflow, no console errors, controls ≥ 44 px.
- [x] **Step 3:** Run the Impeccable detector on changed files.
- [x] **Step 4:** Commit, push, watch CI and deploy.
