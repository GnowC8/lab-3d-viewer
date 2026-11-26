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
npm run dev
```

- **Web App (Vite)**: http://localhost:5173
- **Local Data API**: http://localhost:3001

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
