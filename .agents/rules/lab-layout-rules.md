# Lab 3D Layout Planner — Workspace Rules

1. **Incremental Modeling Only**: Never rebuild the application when adding or updating lab objects, room dimensions, or zones. Update `data/*.json` (and add parametric geometry types only if needed).
2. **Preserve User Edits**: Always read the latest `data/room.json`, `data/inventory.json`, and `data/layouts/*.json` from disk before making edits so positions/rotations saved from the web UI are never overwritten.
3. **Never Delete Existing Objects**: Do not remove or overwrite previously declared objects or zones unless explicitly requested by the user.
4. **Honest Verification Status**: Always set `verificationStatus` (`measured` | `estimated` | `unknown`) accurately. Never mark estimated or placeholder dimensions as `measured`, and never invent real lab measurements.
5. **Standard Units**: Store all dimensions and coordinates in millimeters (`mm`) and rotations in degrees (`deg`).
6. **Document Changes**: Log every structural or data update in `docs/change_log.md`.
