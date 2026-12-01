# Changelog

All notable changes to **Lab 3D Viewer** (`lab-layout-planner`) are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

For full historical incremental modeling logs (v1.0.0–v1.31.1), see [`docs/change_log.md`](docs/change_log.md).

## [Unreleased]
### Added
- Repository professionalization: `LICENSE` (MIT for source code), `assets/ATTRIBUTIONS.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, GitHub Issue/PR templates, and `.github/workflows/ci.yml`.
- `scripts/validate_data.mjs` (`npm run validate:data`) for validating `data/*.json` schemas.
- `docs/repository_audit.md` documenting repository structure, licensing, and privacy audit.

### Changed
- Aligned `package.json` version with changelog (`1.31.1`).
- Anonymized `data/members.json` sample profiles for public repository safety.
- Moved root preview HTML/media files into `docs/previews/` and Python modeling scripts into `scripts/modeling/`.

## [1.31.1] - 2026-12-01
### Added
- Custom UV face texture support (`faceTexture` on `MemberProfile`) for Rocketbox `*_head` materials in `HumanInstanceMesh.tsx`.

## [1.31.0] - 2026-12-01
### Added
- Microsoft Rocketbox / CodeLove Human Asset Library (`business-male-02.glb`, `business-male-01.glb`, 7 animation clips) and `src/modules/human/human.registry.ts` with `MeshoptDecoder` and `Bip01` retargeting.

## [1.30.0] - 2026-12-01
### Added
- Auto-rigging script `scripts/rig_office_human_glb.mjs` mapping 77 meshes onto a 19-bone humanoid skeleton.

## [1.29.1] - 2026-12-01
### Changed
- Updated `steel_workbench` lower frame to an H-frame structure in `ParametricObject.tsx` and `data/object_library.json`.

## [1.29.0] - 2026-12-01
### Added
- Parametric `oil_free_air_compressor` (`600 x 300 x 600 mm`) component and library entry.

## [1.28.0] - 2026-12-01
### Changed
- Simplified Read-Only Viewer header, removed redundant viewport status pills/footer, and disabled `Labels` and `showAxes` by default.

## [1.26.0] - 2026-12-01
### Added
- Right-click context menu and **Model Inspector (Isolate View)** with `Iso / Front / Rear / Left / Right / Top` views, W/D/H dimensions, and Live Animation toggle.

## [1.25.0] - 2026-12-01
### Changed
- Rebuilt `vinawind_standing_fan` (`450 x 400 x 1300 mm`) with `InstancedMesh` curved guard wires, horizontal logo, and aerodynamic blades.

## [1.20.0] - 2026-11-26
### Added
- Initial tagged milestone (`v1.20.0`) including parametric equipment, dimension/smart-alignment tools, workspace zones, and standalone viewer export.
