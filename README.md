# Orbit Studio

A single-user workspace for comparing job requirements with project evidence, tracking applications and preparing for interviews. The browser keeps edits locally while a Worker synchronizes a versioned copy across devices.

## Run the demo

Use Node.js 24 or Node.js 22.13+ with npm. From the repository root, run

```sh
npm test
npm run demo
```

Open http://127.0.0.1:4174 in a separate browser profile. No dependency install or account is needed for these commands. Press Ctrl+C to stop. The demo uses in-memory SQLite and a fixed local identity. Browser storage can persist after restart. Clear site data for a fresh start. Use fictional data only.

### A five-minute walkthrough

1. Open **More → Discover**. Inspect the sample posting and compare its technical terms with the project evidence.
2. Save the role, open **Applications**, enter an application date, change the stage to Applied and assign a résumé label. Inspect **Résumé performance** to see the denominator change.
3. In **Portfolio audit**, choose a saved source excerpt and add its suggested test to the learning roadmap. The demo uses saved examples only.
4. Record a fictional outcome in **Internship journal**. Review the generated bullet and create a separate draft. An edit invalidates prior approval before export.

## Design decisions

- Workspace saves use optimistic concurrency. A stale write returns HTTP 409 so the user can resolve the conflict.
- Application imports deduplicate by message ID. The tracker keeps distinct positions and supports uncertain matches in Review.
- Skill coverage is a transparent technical-term heuristic. Conversion rates use observed stages and can miss historical events.
- Audits check specific source markers. They do not execute repository code or certify code quality.

See [architecture and synchronization](docs/architecture.md) and [deployment boundaries](docs/hosting.md).

## Repository map

| Path | Responsibility |
| --- | --- |
| public/orbit | Browser UI, scoring, review and synchronization |
| worker | HTTP entry point, application services and GitHub adapters |
| drizzle and db | SQL migrations and schema |
| extension | Optional job capture extension |
| app, components, hooks, lib, vendor | Framework shell, shared UI and hosting dependencies |
| scripts | Local demo, smoke tests and hosting build support |

The CI workflow runs the dependency-free test suites on Node 22 and 24 for pushes and pull requests. It has read-only repository permissions and no deployment step.
