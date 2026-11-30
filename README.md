# Lab 3D Layout Planner

Ứng dụng web local tương tác 3D giúp mô hình hóa, quản lý và quy hoạch không gian phòng lab cơ điện tử theo quy trình tăng dần (incremental modeling).

> **Lưu ý**: Đây là công cụ bố trí không gian kỹ thuật (spatial layout planner), không phải phần mềm CAD chính xác cao. Tất cả đơn vị lưu trữ chuẩn là **milimét (mm)**.

## Công nghệ sử dụng

- **Frontend**: React, TypeScript, Vite, Three.js, React Three Fiber, Drei, Zustand, Lucide Icons
- **Backend / Persistence**: Local Node.js API (Express + Chokidar + Server-Sent Events)
- **Data**: JSON tách biệt hoàn toàn khỏi source code trong thư mục `data/`

## Cấu trúc thư mục

```text
lab-layout-planner/
├── .agents/rules/          # Antigravity workspace rules
├── data/                   # Dữ liệu JSON (tách biệt với source code)
│   ├── room.json
│   ├── object_library.json
│   ├── inventory.json
│   └── layouts/
│       ├── current_layout.json
│       └── proposed_layout_01.json
├── docs/                   # Tài liệu quản lý dự án
│   ├── requirements.md
│   ├── architecture.md
│   ├── data_schema.md
│   └── change_log.md
├── server/                 # Local Node.js API & file watcher
├── src/                    # React + R3F frontend
├── AGENTS.md               # Quy tắc làm việc cho AI Agent
└── README.md
```

## Khởi chạy ứng dụng

```bash
npm install
npm run build:viewer   # Cần chạy trước ít nhất 1 lần để dùng tính năng Export HTML Viewer
npm run dev
```

- **Web App (Vite)**: http://localhost:5173
- **Local Data API**: http://localhost:3001

## Đóng gói & Bàn giao mã nguồn (Designer Mode)

Khi bàn giao toàn bộ dự án để người khác tự cài đặt, chỉnh sửa layout và lưu dữ liệu JSON:

1. **Tệp/thư mục cần giữ khi đóng gói (Git hoặc ZIP)**:
   - Giữ lại: `src/`, `server/`, `data/`, `assets/`, `docs/`, `scripts/`, `index.html`, `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `vite.viewer.config.ts`.
   - Không cần gửi kèm (có thể xóa trước khi nén): `node_modules/`, `dist/`, `dist-viewer/`.
2. **Hướng dẫn người nhận cài đặt & chạy**:
   - Cài đặt **Node.js (LTS)**.
   - Mở terminal tại thư mục gốc dự án và chạy:
     ```bash
     npm install
     npm run build:viewer
     npm run dev
     ```
   - Trên Windows PowerShell nếu báo không tìm thấy `node`/`npm`, thêm đường dẫn Node.js trước khi chạy:
     ```powershell
     $env:Path = "C:\Program Files\nodejs;" + $env:Path
     ```
   - Mở trình duyệt tại `http://localhost:5173`.

## Xuất bản xem 3D độc lập (Standalone HTML Viewer)

- Nhấn **Export HTML** trên thanh công cụ để tạo file `lab_layout_viewer.html` nhúng toàn bộ dữ liệu layout, CSS, IIFE JS và model `.glb`.
- File này chạy trực tiếp trên Chrome/Edge qua `file://` không cần Internet, Node.js hay backend.

## Tính năng chính (v1.0)

- Không gian phòng 3D hình chữ nhật với kích thước chỉnh sửa trực tiếp (mm)
- Lưới tọa độ (mm/m) và hệ trục XYZ
- Camera xoay tự do, zoom, pan, chuyển đổi **Perspective View** và **Top View**
- Chọn, di chuyển (kéo/TransformControls), xoay, thay đổi kích thước vật thể
- Thêm vật thể từ thư viện tham số, nhân bản, xóa
- Phân vùng không gian làm việc (Workspace Zones)
- Object Explorer, Properties Panel, Top Toolbar, Status Bar
- Lưu / mở lại nhiều layout, Undo / Redo, Import / Export JSON
- Đồng bộ trực tiếp (Live Update) hai chiều giữa giao diện web và file JSON trên ổ cứng

## Tài liệu tham khảo

- [AGENTS.md](./AGENTS.md)
- [docs/requirements.md](./docs/requirements.md)
- [docs/architecture.md](./docs/architecture.md)
- [docs/data_schema.md](./docs/data_schema.md)
- [docs/change_log.md](./docs/change_log.md)
