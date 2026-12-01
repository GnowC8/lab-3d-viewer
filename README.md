# Lab 3D Viewer (`lab-layout-planner`)

**Interactive 3D Laboratory Layout & Equipment Planning**

> An interactive web-based 3D laboratory layout planner supporting parametric equipment, workspace management, animated visualization, and standalone viewer export.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6.svg)](tsconfig.json)
[![React](https://img.shields.io/badge/React-18.3-61DAFB.svg)](package.json)
[![Three.js](https://img.shields.io/badge/Three.js-0.169-000000.svg)](package.json)
[![Live Viewer](https://img.shields.io/badge/Demo-GitHub%20Pages-22c55e.svg)](https://gnowc8.github.io/lab-3d-viewer/)

🇻🇳 [Tiếng Việt (README.vi.md)](README.vi.md)

---

## Live Demo

- **Standalone 3D Viewer:** https://gnowc8.github.io/lab-3d-viewer/

---

## Screenshots

| Perspective 3D View | Top Plan View |
|---|---|
| ![Perspective View](docs/images/perspective-view.png) | ![Top Plan View](docs/images/top-view.png) |

| Equipment Library & Properties | Model Inspector (Isolate View) |
|---|---|
| ![Equipment Library & Properties](docs/images/library-properties.png) | ![Model Inspector](docs/images/model-inspector.png) |

---

## Key Features

- **Interactive 3D Room & Cutout Geometry:** Parametric room enclosure (`mm`-based coordinates) with wall cutouts, double doors, windows, and whiteboards.
- **Parametric Equipment Library:** Drag-and-drop library (`data/object_library.json`) featuring CNC machines (`cnc_micromill_2000`, `cnc_mirac_pc`, CNC Laser), workbenches (`IntegratedDeskBench`, H-frame steel workbench), Vision Bowl Feeder, Double-Door Steel Cabinet, Air Compressors, Electrical Control Cabinet, and Vinawind Standing Fan.
- **Surface Mounting & Attach/Detach:** Snap equipment onto host workbench surfaces with footprint bounds checking and synchronized move/rotate.
- **Dimension, Smart Distance & Smart Alignment:** AutoCAD-style linear/aligned/object/wall dimensions, live 4-direction clearance readouts, and object/wall snapping.
- **Workspace Zones:** Interactive rectangle/polygon zone creation, area/perimeter calculation, and clean/overview/detail visibility modes.
- **Model Inspector (Isolate View):** Right-click any 3D object to inspect it in isolation with `Iso / Front / Rear / Left / Right / Top` views, W×D×H dimension guides, and Live Animation preview.
- **Human Module (Rocketbox + Custom Rig):** Skeletal `SkinnedMesh` characters (`business-male-01`, `business-male-02`, and custom 19-bone fallback) with `AnimationMixer` cross-fade (`Idle`, `Walk`, `Talk`, etc.).
- **Live File Sync & Standalone Export:** Express + Chokidar backend with Server-Sent Events (SSE) for real-time JSON reload, plus single-file offline HTML Viewer export (`npm run build:viewer`).

---

## System Architecture

```text
React + R3F + Drei + Zustand (src/)
        │
        ├── HTTP + SSE (/api/*) ──▶ Express + Chokidar Server (server/index.ts)
        │                                  │
        │                                  ▼
        │                         JSON Data Store (data/*.json)
        │
        └── Standalone Bundle (vite.viewer.config.ts) ──▶ Single-file HTML / GitHub Pages (main)
```

- **Storage Units:** All dimensions and coordinates are stored in **millimeters (`mm`)**, rotations in **degrees (`deg`)**, with origin `(0, 0, 0)` at the rear-left floor corner (`+X` right, `+Y` up, `+Z` forward).
- **Schema Reference:** See [`docs/data_schema.md`](docs/data_schema.md) and [`docs/architecture.md`](docs/architecture.md).

---

## Technology Stack

- **Frontend:** React 18, TypeScript, Vite 5, Three.js, React Three Fiber, Drei, Zustand, Lucide Icons
- **Backend / Sync:** Node.js, Express, Chokidar, Server-Sent Events (SSE)
- **3D Assets:** Parametric Three.js geometries + GLB assets (`Meshopt` + WebP support)
- **Deployment:** Standalone IIFE bundle exported to `deploy-viewer/` (`main` branch on GitHub Pages)

---

## Repository Structure

```text
lab-3d-viewer/
├── .github/
│   ├── workflows/ci.yml        # TypeScript, data validation, app & viewer builds
│   ├── ISSUE_TEMPLATE/         # Bug, feature, and 3D model request templates
│   └── PULL_REQUEST_TEMPLATE.md
├── .agents/                    # Workspace rules for AI assistants
├── assets/                     # Internal GLB equipment/furniture & ATTRIBUTIONS.md
├── public/assets/humans/       # Microsoft Rocketbox GLBs, animations & MIT licenses
├── data/                       # JSON room, object library, members & layouts
├── docs/                       # Architecture, schema, audit report & previews
├── scripts/                    # Validation, GLB generation, rigging & deploy scripts
├── server/                     # Local Express API + Chokidar SSE watcher
├── src/                        # React + Three.js application & viewer source
├── AGENTS.md                   # AI Agent workflow & commit conventions
├── CHANGELOG.md                # Keep a Changelog release history
├── CONTRIBUTING.md             # Contribution guidelines
└── LICENSE                     # MIT License (source code)
```

---

## Installation & Quick Start

### Prerequisites
- **Node.js** >= 20
- **npm** >= 10

### Setup & Run Locally

```bash
git clone https://github.com/GnowC8/lab-3d-viewer.git
cd lab-3d-viewer
npm install
npm run build:viewer   # Required once before using Export HTML Viewer
npm run dev            # Starts API server (127.0.0.1:3001) + Vite (localhost:5173)
```

### Verification & Deployment Scripts

```bash
npx tsc --noEmit       # TypeScript type-check
npm run validate:data  # Validate room, library, members & layout JSONs
npm run build          # Build full editor application
npm run build:viewer   # Build standalone read-only viewer bundle
npm run deploy:pages   # Build viewer & push index.html to GitHub Pages (main branch)
```

---

## Development Workflow

- `source-code` is the default development branch.
- `main` hosts the compiled standalone `index.html` for GitHub Pages.
- Create short-lived branches (`feature/*`, `fix/*`, `docs/*`, `refactor/*`) from `source-code` and open Pull Requests using [Conventional Commits](CONTRIBUTING.md#commit-conventions).

---

## Roadmap

- Split monolithic components (`ParametricObject.tsx`, `PropertiesPanel.tsx`, `useLabStore.ts`) into modular files.
- Add unit tests (Vitest) for `src/utils/geometryMath.ts` and `src/utils/surfacePlacement.ts`.
- Expand Human Module behavior anchors (interactive seat/desk/CNC targeting) and additional Rocketbox avatars.
- Add `schemaVersion` migration helpers for backward-compatible layout JSON upgrades.

---

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) before opening an Issue or Pull Request.

---

## License

- **Source Code:** Licensed under the [MIT License](LICENSE).
- **3D Assets & Animations:** Governed by their respective licenses documented in [`assets/ATTRIBUTIONS.md`](assets/ATTRIBUTIONS.md) and [`public/assets/humans/licenses/`](public/assets/humans/licenses/ATTRIBUTION.md).

## Acknowledgments

- [Three.js](https://threejs.org/) & [React Three Fiber](https://docs.pmnd.rs/react-three-fiber/)
- [Microsoft Rocketbox Avatar Library](https://github.com/microsoft/Microsoft-Rocketbox) & [models.codelove.in](https://models.codelove.in/) (MIT License)
