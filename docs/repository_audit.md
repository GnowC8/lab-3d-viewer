# Repository Audit Report — Lab 3D Viewer

- **Repository:** `https://github.com/GnowC8/lab-3d-viewer`
- **Local Workspace:** `d:\lab-layout-planner`
- **Audit Date:** 2026-12-01
- **Current Checked-out Branch:** `wip/human-model` (with uncommitted human module changes)
- **Remote Branches:** `origin/source-code` (development source), `origin/main` (deployed standalone viewer `index.html`)
- **Latest Git Tag:** `v1.20.0`

---

## 1. Executive Summary

The project is functionally rich and well-separated between runtime data (`data/`) and React/R3F frontend (`src/`) + Express/Chokidar backend (`server/`). However, before opening the repository to public contributors, several **licensing, data-privacy, versioning, and repository-hygiene** gaps must be resolved.

---

## 2. Audit Findings by Severity

### Critical
1. **No Software `LICENSE` File in Repository Root**
   - Publicly hosting source code without a `LICENSE` leaves default copyright restrictions in place, preventing legitimate open-source reuse or Pull Requests.
   - *Action:* Owner must confirm an open-source license (e.g., MIT) for project-owned source code while keeping third-party 3D assets governed by their respective licenses.
2. **Missing Central Third-Party Asset Attribution (`assets/ATTRIBUTIONS.md`)**
   - Binary `.glb` assets exist in `assets/characters/`, `assets/equipment/`, `assets/furniture/`, and on `wip/human-model` (`public/assets/humans/`), sourced from custom scripts, external tools, and Microsoft Rocketbox / CodeLove.
   - *Action:* Document every third-party model's author, source URL, license, and redistribution rights before public release.

### High
3. **Potentially Sensitive Internal Data Tracked in `data/`**
   - `data/members.json` contains real-looking full names and team roles.
   - `data/layouts/current_layout.json` and `data/room.json` represent the actual physical lab layout.
   - *Action:* Decide whether to replace tracked `data/` with anonymized sample data and keep real lab data private/untracked.
4. **Version Mismatch Across Files**
   - `package.json`: `"version": "1.0.0"`
   - Git tag: `v1.20.0`
   - `docs/change_log.md`: up to `1.31.1` (and `1.29.1` on `source-code`)
   - *Action:* Align `package.json`, `CHANGELOG.md`, and Git tags on a single Semantic Versioning baseline.
5. **No Automated CI Checks (`.github/workflows/` Missing)**
   - No GitHub Actions workflow validates `tsc --noEmit`, `npm run build`, or `npm run build:viewer` on pushes and Pull Requests.
6. **Missing Open-Source Governance Files**
   - Missing `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `.github/ISSUE_TEMPLATE/`, and `.github/PULL_REQUEST_TEMPLATE.md`.

### Medium
7. **Root Directory Clutter & Large Binary Artifacts Tracked in Git**
   - Tracked root files include 5 standalone `preview_*.html` files (`1.25 MB – 2.55 MB` each), `spindle_rotation.gif` (`700 KB`), `vinawind_fan_v02.glb` (`470 KB`), `spindle_test_rig_v01.glb`, `vinawind_preview_v02.png`, `build_spindle.py`, and `build_vinawind_v02.py`.
   - Reference scan across `src/`, `server/`, and `scripts/` confirmed **zero runtime imports** of these root preview/build artifacts.
8. **Monolithic Source Files Impacting Maintainability**
   - `src/components/scene/ParametricObject.tsx` (~118 KB)
   - `src/components/ui/PropertiesPanel.tsx` (~89 KB)
   - `src/store/useLabStore.ts` (~55 KB)
   - *Action:* Refactor incrementally into focused per-equipment components and store slices after baseline hygiene is complete.
9. **Documentation Language & Presentation (`README.md`)**
   - `README.md` is currently in Vietnamese and lacks real application screenshots (`docs/images/` does not exist yet).
10. **Leftover Atomic-Write Temp Files in `data/layouts/`**
    - 21 `current_layout.json.*.tmp` files exist locally (ignored by `.gitignore`, safe from Git, but should be cleaned up and prevented in `server/index.ts` on rename failure).

### Low
11. **Naming Inconsistency (`lab-layout-planner` vs. `lab-3d-viewer`)**
    - `package.json` uses `"name": "lab-layout-planner"` while GitHub repository and Pages URL use `lab-3d-viewer`.
12. **No Automated Unit Tests Yet**
    - Pure math/geometry utilities (`src/utils/geometryMath.ts`, `surfacePlacement.ts`, `zoneGeometry.ts`) have no unit test suite yet.

---

## 3. Current vs. Proposed Repository Structure (Incremental)

Rather than moving `assets/` or creating empty placeholder directories (`tests/`, empty script subfolders), only clean up root clutter and add standard GitHub/open-source files:

```text
lab-3d-viewer/
├── .github/
│   ├── workflows/
│   │   └── ci.yml                  # TypeScript + Vite app & viewer build check
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.yml
│   │   ├── feature_request.yml
│   │   └── model_request.yml
│   └── PULL_REQUEST_TEMPLATE.md
├── .agents/                        # Existing agent rules
├── assets/
│   ├── ATTRIBUTIONS.md             # New: central third-party asset manifest
│   ├── characters/
│   ├── equipment/
│   └── furniture/
├── data/                           # Sample/public or active lab JSONs
├── docs/
│   ├── images/                     # Real app screenshots for README
│   ├── previews/                   # Moved from root: preview_*.html, *.png, *.gif
│   ├── architecture.md
│   ├── data_schema.md
│   ├── repository_audit.md         # This report
│   └── requirements.md
├── scripts/
│   ├── modeling/                   # Optional move: build_spindle.py, build_vinawind_v02.py
│   └── deploy_viewer_pages.mjs     # Existing GitHub Pages deploy script
├── server/
├── src/
├── AGENTS.md                       # Updated with Conventional Commits & branch rules
├── CHANGELOG.md                    # Migrated from docs/change_log.md (Keep a Changelog)
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── LICENSE                         # Pending owner confirmation (e.g., MIT for code)
├── README.md                       # English primary README
├── README.vi.md                    # Vietnamese README
└── SECURITY.md
```

---

## 4. Phased Implementation Plan

### Batch 1 — Foundation, Licensing & Conventions (Low Risk)
- **Files to create:** `LICENSE` (after approval), `assets/ATTRIBUTIONS.md`, `CHANGELOG.md` (migrated from `docs/change_log.md`).
- **Files to update:** `package.json` (sync version), `AGENTS.md` (add Conventional Commits & branch naming rules).

### Batch 2 — Automated CI & Data Validation
- **Files to create:** `.github/workflows/ci.yml` (runs `npm ci`, `npx tsc --noEmit`, `npm run build`, `npm run build:viewer` on PRs & pushes to `source-code`), `scripts/validate_data.mjs` (validates `data/*.json` against schema rules).

### Batch 3 — Root Cleanup & Data Privacy
- Move `preview_*.html`, `vinawind_preview_v02.png`, `spindle_rotation.gif` into `docs/previews/` (or exclude large generated previews from Git if not needed).
- Remove stale `data/layouts/*.tmp` files.
- Apply owner's decision on anonymizing `data/members.json` and `data/layouts/current_layout.json`.

### Batch 4 — Professional README & Community Templates
- Capture real screenshots from `http://localhost:5173/` into `docs/images/` (Perspective, Top Plan, Component Library, Properties Panel, Live Animation, Workspace Zones).
- Rewrite `README.md` in English + keep `README.vi.md`.
- Add `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `.github/ISSUE_TEMPLATE/*`, `.github/PULL_REQUEST_TEMPLATE.md`.

### Batch 5 — Incremental Code Refactoring (Long-Term)
- Split `ParametricObject.tsx`, `PropertiesPanel.tsx`, and `useLabStore.ts` incrementally with `npm run build` verification at each step.
- Add Vitest unit tests for `src/utils/geometryMath.ts` and `src/utils/surfacePlacement.ts`.

---

## 5. Decisions Requiring Owner Approval

Before modifying source code, moving files, or pushing to GitHub, please confirm:

1. **Public Data Policy:** Should `data/members.json` and `data/layouts/current_layout.json` be replaced with anonymized sample data before making the repository public?
2. **Source Code License:** Do you approve applying the **MIT License** to all project-owned source code (while third-party 3D models keep their own licenses in `assets/ATTRIBUTIONS.md`)?
3. **Version Baseline:** Should we align `package.json` and `CHANGELOG.md` with the existing Git tag (`v1.20.0` → next `v1.21.0`) or bump to `v1.31.0` to match `docs/change_log.md`?
4. **Human Model Branch (`wip/human-model`):** Should `wip/human-model` stay separate for now, or be finalized/merged into `source-code` before Batch 1–3?
5. **Root Preview Artifacts:** Should `preview_*.html` and `build_*.py` be moved to `docs/previews/` & `scripts/modeling/`, or removed from Git tracking altogether?
