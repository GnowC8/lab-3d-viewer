# Contributing to Lab 3D Viewer

Thank you for your interest in improving **Lab 3D Viewer**!

## Getting Started

1. **Fork** the repository on GitHub (`https://github.com/GnowC8/lab-3d-viewer`).
2. **Clone** your fork locally:
   ```bash
   git clone https://github.com/<your-username>/lab-3d-viewer.git
   cd lab-3d-viewer
   ```
3. **Install dependencies**:
   ```bash
   npm install
   ```
4. **Create a branch** from `source-code`:
   - `feature/<short-name>`
   - `fix/<short-name>`
   - `docs/<short-name>`
   - `refactor/<short-name>`
   - `perf/<short-name>`

## Development & Verification

Before opening a Pull Request, verify that all checks pass:

```bash
npx tsc --noEmit
npm run validate:data
npm run build
npm run build:viewer
```

## Coding & Data Conventions

- **Units & Coordinates:** Always store dimensions and coordinates in **millimeters (`mm`)** and rotations in **degrees (`deg`)**. Origin `(0, 0, 0)` is the rear-left floor corner (`+X` right, `+Y` up, `+Z` forward).
- **Data Separation:** Keep lab data in `data/` separate from React components in `src/`. Do not hardcode layout objects inside components.
- **Verification Status:** Every room/object must accurately specify `verificationStatus` (`measured`, `estimated`, or `unknown`).
- **3D Asset Rules:**
  - Only submit GLB/texture assets with clear, compatible open-source or original licenses.
  - Document every third-party asset in `assets/ATTRIBUTIONS.md` (author, source URL, license, redistribution permission).
  - Do not commit personal photos or private internal lab data.

## Commit Conventions

This project follows **Conventional Commits**:

- `feat: add new parametric equipment or feature`
- `fix: resolve positioning or rendering bug`
- `docs: update README or schema documentation`
- `refactor: modularize store or scene components`
- `perf: optimize GLB loading or draw calls`
- `test: add data validation or unit tests`
- `chore: maintenance or dependency updates`
- `ci: update GitHub Actions workflow`

## Submitting a Pull Request

- Target the `source-code` branch (never `main`, which only stores GitHub Pages deployment builds).
- Fill out `.github/PULL_REQUEST_TEMPLATE.md` and attach screenshots for UI or 3D visual changes.
