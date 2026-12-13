# Architecture

The hosted version assumes one owner. The local demo replaces the hosted gateway and D1 with a loopback HTTP adapter and temporary SQLite database.

```mermaid
flowchart TD
  UI["Browser workspace"] <--> Cache["Local drafts and revision"]
  UI --> Gate["Private host authentication"]
  Jobs["Authorized background jobs"] --> Gate
  Gate --> API["Worker API"]
  API --> DB[("D1 database")]
  API --> GH["Public GitHub repository reads"]
  Clip["Optional job capture"] --> UI
```

## Two devices editing the same workspace

The database updates a row only when its revision matches the request. A failed comparison leaves the stored copy untouched.

```mermaid
sequenceDiagram
  participant A as Laptop
  participant B as Phone
  participant W as Worker
  participant D as Database
  A->>W: Save revision 4
  W->>D: Update where revision equals 4
  D-->>W: One row changed
  W-->>A: Revision 5
  B->>W: Save revision 4
  W->>D: Update where revision equals 4
  D-->>W: Zero rows changed
  W-->>B: 409 conflict
  B->>W: Read latest copy for review
```

## Data boundaries

| Route | Purpose |
| --- | --- |
| /api/workspace | Per-owner JSON state with a 750,000-byte request limit |
| /api/imports | Single-owner application metadata and latest source IDs |
| /api/discovery | Shared feed for the private installation |
| /api/coaching | Explicit submissions and review results |
| /api/activity, /api/analytics, /api/audit | Read-only public repository data |

The tests use SQLite and mocked GitHub responses. The smoke test loads every asset referenced by the shell and exercises the real workspace handler. Neither suite verifies the external hosting gateway.
