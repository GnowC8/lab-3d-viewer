# Change Log — Lab 3D Layout Planner

Mọi thay đổi về kiến trúc, dữ liệu phòng lab, thư viện vật thể và layout đều được ghi nhận tại đây.

## [1.0.0] - 2026-11-26
### Added
- Khởi tạo dự án **Lab 3D Layout Planner** (React, TypeScript, Vite, Three.js, React Three Fiber, Drei, Zustand, Local Node.js API).
- Thiết lập Git repository, `README.md`, `AGENTS.md`, `.agents/rules/lab-layout-rules.md` và bộ tài liệu trong `docs/`.
- Tạo kiến trúc dữ liệu tách biệt trong `data/`:
  - `data/room.json`: Phòng chữ nhật trống với kích thước placeholder (`8000 × 6000 × 3200 mm`, `verificationStatus: "unknown"`).
  - `data/object_library.json`: Bộ mẫu vật thể tham số cơ bản cho phòng lab cơ điện tử.
  - `data/inventory.json`: Danh mục tài sản rỗng sẵn sàng cập nhật tăng dần.
  - `data/layouts/current_layout.json` & `data/layouts/proposed_layout_01.json`: Layout khởi tạo phòng trống.
- Xây dựng Local Node.js API (`server/index.ts`) với Express + Chokidar + SSE live sync.
- Xây dựng giao diện kỹ thuật 3D hoàn chỉnh (Top Toolbar, Object Explorer, 3D Viewport, Properties Panel, Status Bar) hỗ trợ Perspective/Top View, TransformControls (Move/Rotate), Snap, Zones, Undo/Redo, Import/Export JSON và Live Update.
