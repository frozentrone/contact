# Contact Caller PWA v2.5.1

- Fixes a `Not contacted` contact displaying an advanced Lead Status such as `Viewing arranged`.
- Enforces the invariant: when Call Outcome is `Not contacted`, Lead Status is `New`.
- Applies the correction to fresh worksheet loads, restored IndexedDB snapshots and defensive UI rendering.
- Other Call Outcomes do not automatically erase an existing Lead Status.
- Retains strict local-first, sync-only Google Sheets access from v2.5.0.
