# Vibe Engine — Impeccable + Superpowers polish

## Intent

Apply the Impeccable craft floor and the Superpowers verification discipline to the
existing Vibe Engine surface. This is **refinement, not redesign**: the procedural
galaxy, the copy, the identity and the three controls stay.

## Why now

The surface already ships and passes CI. A craft review found banned patterns and
interaction gaps that would otherwise harden into the identity.

## Goals

- Remove craft-floor violations: eyebrow above the heading, gradient text, decorative
  `01/02/03` indices, and the blunt reduced-motion kill.
- Make the real keyboard shortcuts visible and exposed to assistive technology.
- Raise every control to a 44 px touch target and verify 390 / 834 / 1440 px.
- Respect reduced motion inside the 3D loop, not only in CSS.
- Complete social, SEO and PWA metadata with a real 1200×630 Open Graph image.
- Keep the galaxy as the one authored moment.

## Non-goals

- No new visual world, rebrand or new product claims.
- No changes to the Java API or the audit tooling.
- No new dependencies.

## Approaches

**A. Craft-floor polish (chosen).** Targeted edits to `src/ui/hud.ts`, `src/styles.css`,
`src/app/App.ts`, `index.html` and new static metadata. Preserves the incumbent world and
fixes the verified defects.

**B. Bolder typographic redesign (rejected).** The title already carries the page; a new
world would be a redesign, not a polish, and is outside the request.

**C. No-op (rejected).** The banned eyebrow/gradient/indices and the Space-key double
activation are real defects.

## Decisions

- Solid ink title with weight contrast; no gradient. Emphasis comes from weight, not color effects.
- The eyebrow is deleted; `BELENTANI` moves to the footer status as a signature.
- Buttons expose `S`, `Espacio`, `F` plus `aria-keyshortcuts`; the decorative indices go.
- Minimum control height 44 px; `.hint` contrast raised.
- `prefers-reduced-motion` scales shader time and rotation to 15 % instead of freezing the scene.
- Global shortcuts ignore button/link targets so native activation does not double-fire.
- OG image is a real 1200×630 crop of the production render; add manifest, icon and JSON-LD.
- Browser surfaces get palette-aware selection, caret and scrollbar colors.

## Verification

- `npm run typecheck`, `npm run test:run`, `npm run build`.
- Playwright at 1440×900, 834×1112 and 390×844: no overflow, no console errors,
  controls ≥ 44 px.
- Impeccable detector on the changed files.
- CI green; Pages and Vercel redeployed.
