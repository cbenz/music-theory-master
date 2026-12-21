# Local-first PWA, no backend

The first surface is a responsive, installable PWA whose data lives in a local data file on the device, with no server and no online account. Multilingual support (FR/EN at launch) and English identifiers and URLs are in place from the first screen.

## Considered options

- **Online accounts and backend**: deferred. It would be required for web sync but adds authentication and hosting before the pedagogy is settled.
- **Native mobile first**: deferred. A native client (for example GPUI or another toolkit) remains an option later if rendering or real-time audio demands it.

## Consequences

- Progress, pinned questions and review items are stored locally and must be exportable/importable for backup and future sync.
- The technology stack is deliberately left open until the domain model is stable; the domain logic must stay independent of the UI layer.
