# Third-Party & Project 3D Asset Attributions

All project-owned source code is licensed under the root `LICENSE` (MIT).
3D models, textures, and animations in this repository are tracked below with their respective authors, sources, and redistribution terms.

---

## 1. Third-Party Human Assets (Microsoft Rocketbox / CodeLove)

| Asset Name | Author / Upstream | Source URL | License | Redistribution | Local Path | Notes |
|---|---|---|---|---|---|---|
| Businessman 02 (`business-male-02.glb`) | Microsoft Rocketbox / CodeLove | https://models.codelove.in/models/business-male-02/ | MIT (`MICROSOFT_ROCKETBOX_MIT_LICENSE.txt`) | Allowed with MIT notice | `public/assets/humans/models/business-male-02/business-male-02.glb` | 7,448 tris, 80-joint `Bip01` skeleton |
| Businessman 01 (`business-male-01.glb`) | Microsoft Rocketbox / CodeLove | https://models.codelove.in/models/business-male-01/ | MIT (`MICROSOFT_ROCKETBOX_MIT_LICENSE.txt`) | Allowed with MIT notice | `public/assets/humans/models/business-male-01/business-male-01.glb` | 7,435 tris, 80-joint `Bip01` skeleton |
| Rocketbox Animation Pack (7 `.glb` clips) | Microsoft Rocketbox / CodeLove | https://github.com/microsoft/Microsoft-Rocketbox | MIT (`MICROSOFT_ROCKETBOX_MIT_LICENSE.txt`) | Allowed with MIT notice | `public/assets/humans/animations/*.glb` | Idle, Look Around, Walk, Talk, Thoughtful, Wave, Run |

---

## 2. Project-Generated GLB Assets

Generated programmatically by scripts inside `scripts/` and `scripts/modeling/` for use with this project:

| Asset Name | Generator Script | License | Local Path | Notes |
|---|---|---|---|---|
| `chair_blue_folding.glb` | `scripts/generate_blue_folding_chair_glb.mjs` | MIT (Project) | `assets/furniture/chair_blue_folding.glb` | Blue folding lab chair |
| `desk_grey_panel.glb` | `scripts/generate_desk_grey_panel_glb.mjs` | MIT (Project) | `assets/furniture/desk_grey_panel.glb` | Grey panel workstation desk |
| `monitor_desktop.glb` | `scripts/prepare_equipment_glbs.mjs` | MIT (Project) | `assets/equipment/monitor_desktop.glb` | Desktop monitor |
| `fan_standing.glb` | `scripts/prepare_equipment_glbs.mjs` | MIT (Project) | `assets/equipment/fan_standing.glb` | Legacy standing fan mesh |
| `lab_member_base.glb` | `scripts/generate_base_human_glb.mjs` / `scripts/rig_office_human_glb.mjs` | MIT (Project) | `assets/characters/lab_member_base.glb` | Custom 19-bone humanoid fallback |
| `vinawind_fan_v02.glb` | `scripts/modeling/build_vinawind_v02.py` | MIT (Project) | `assets/equipment/vinawind_fan_v02.glb` | Reference modeling artifact |
| `spindle_test_rig_v01.glb` | `scripts/modeling/build_spindle.py` | MIT (Project) | `assets/equipment/spindle_test_rig_v01.glb` | Reference modeling artifact |
| `human_office_male_v01.glb` | Project asset | MIT (Project) | `assets/characters/human_office_male_v01.glb` | Static source mesh for `rig_office_human_glb.mjs` |
