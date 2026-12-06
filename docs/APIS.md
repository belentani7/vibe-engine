# APIs and integrations

This repository is deliberately explicit about every external surface it touches.

## Consumed at build, CI or audit time

| API | Used by | Authentication |
| --- | --- | --- |
| GitHub REST / GraphQL | `gh` CLI, `scripts/profile_evidence.py` (profile repo), `tools/clone-audit-dedupe.ps1` | `GH_TOKEN` / `GITHUB_TOKEN` from the environment; never written to the repo |
| GitHub Actions | `.github/workflows/ci.yml`, `deploy.yml` | `GITHUB_TOKEN` provided by the runner |
| Vercel | production deploy, project listing | Vercel CLI session (OIDC project token downloaded to `.env.local`, git-ignored) |
| GHCR | Java API container image `ghcr.io/belentani7/vibe-engine-api` | `GITHUB_TOKEN` with `packages: write` in Actions |
| Maven Central | Spring Boot, springdoc, JUnit dependencies | public |
| npm registry | Vite, Three.js, Vitest | public |

## Exposed by the application

### Java 21 API (`server/`)

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Liveness + Java runtime |
| `GET` | `/api/v1/galaxy/config` | Deterministic generation parameters |
| `POST` | `/api/v1/galaxy/points` | Up to 20,000 spiral points |
| `POST` | `/api/v1/quality/evaluate` | Adaptive quality profile |
| `GET` | `/v3/api-docs` | OpenAPI 3 document |
| `GET` | `/actuator/health` | Spring Boot health probe |

### Browser APIs

`WebGL2` · `Web Audio` (`AudioContext`, `AnalyserNode`) · `Page Visibility` · `Fullscreen` ·
`ResizeObserver` · `matchMedia` (`prefers-reduced-motion`) · `Canvas` · `requestAnimationFrame`.

## Security posture

- The frontend makes **zero network calls** at runtime; the deployed demo is fully static.
- No API keys are read from the machine by the app, bundled into `dist/`, or committed.
- The audit script keeps the GitHub token in memory, clones with a temporary tokenized URL and
  immediately rewrites `origin` to the public URL so the token is not persisted in `.git/config`.
- `.env*`, `.env.local`, `.vercel/`, `server/target/` and `audit/repos/` are git-ignored.
- Server errors return a stable JSON shape without stack traces, file paths or upstream messages.

## Intentionally not used

- Paid LLM providers. Keys may exist in the host environment, but this project does not read or
  transmit them and no billable inference call is made by the build, the site or the API.
- Third-party analytics, cookies, fonts or tracking pixels.
- Any write operation against the audited repositories: the audit is read-only.
