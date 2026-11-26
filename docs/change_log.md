# Change Log — Lab 3D Layout Planner

Mọi thay đổi về kiến trúc, dữ liệu phòng lab, thư viện vật thể và layout đều được ghi nhận tại đây.

## [1.1.0] - 2026-11-26 (Update 01 — Lab Room Geometry & Floor Grid)
### Changed
- Mở rộng schema `RoomConfig` (`src/types/lab.ts`, `docs/data_schema.md`) và `RoomEnclosure.tsx` hỗ trợ mặt bằng đa giác 8 đỉnh (`shapeType: "polygon"`, `footprintPolygonMm`, `cutouts`, `doors`, `tileGridMm`, `dimensionVerification`).
- Cập nhật `data/room.json` theo khảo sát thực tế:
  - Length `X = 9850 mm` (`16 × 600 + 250 mm`, hướng từ cửa đi vào, `estimated`).
  - Width `Z = 8650 mm` (`14 × 600 + 250 mm`, `estimated`).
  - Height `Y = 3200 mm` (placeholder, `unknown`).
  - Polygon 8 đỉnh `P0(0,0) → P1(9850,0) → P2(9850,7880) → P3(8850,7880) → P4(8850,8650) → P5(770,8650) → P6(770,6980) → P7(0,6980)` khép về `P0`.
  - Hai góc khuyết: góc trái `770 × 1670 mm (X × Z)` và góc phải `1000 × 770 mm (X × Z)` (`estimated`).
  - Sàn lát gạch màu sáng trung tính với đường ron xám `600 × 600 mm` neo từ `P0`, cắt theo đúng polygon; hiển thị số module gạch `1–16` (X) và `1–14` (Z) trong Top View.
  - Giữ Snap Grid độc lập với các mức `25, 50, 100, 250, 500, 600 mm`.
  - Lưu metadata & ký hiệu tạm thời cho cửa ra vào trên tường trái (`X = 0`, `verificationStatus: "unknown"`), chưa khoét lỗ tường cố định.
- Giữ nguyên phòng trống (`0 objects`, `0 zones`) và cơ chế Local API + SSE Live Update.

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
