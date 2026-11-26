# Kiến trúc hệ thống — Lab 3D Layout Planner

## 1. Tổng quan kiến trúc

```text
+---------------------------------------------------------------+
|                Browser (React + R3F + Zustand)                |
|  - TopToolbar / ObjectExplorer / Viewport3D / PropertiesPanel |
|  - Undo/Redo History Stack                                    |
|  - Debounced Save -> REST API                                 |
|  - EventSource (/api/events) <- Live JSON File Updates        |
+------------------------------+--------------------------------+
                               | HTTP / SSE (Vite Proxy)
                               v
+---------------------------------------------------------------+
|             Local Node.js API Server (Express)                |
|  - GET/PUT /api/room                                          |
|  - GET/PUT /api/library                                       |
|  - GET/PUT /api/inventory                                     |
|  - GET/POST/PUT/DELETE /api/layouts, /api/layouts/:id         |
|  - GET /api/events (SSE) + Chokidar watcher on data/**        |
+------------------------------+--------------------------------+
                               | FS Read / Atomic Write
                               v
+---------------------------------------------------------------+
|                     data/ (JSON Files)                        |
|  - room.json                                                  |
|  - object_library.json                                        |
|  - inventory.json                                             |
|  - layouts/current_layout.json                                |
|  - layouts/proposed_layout_01.json                            |
+---------------------------------------------------------------+
```

## 2. Chuyển đổi đơn vị hiển thị 3D
- Dữ liệu lưu trữ & hiển thị UI: **milimét (mm)**.
- Không gian Three.js nội bộ: **mét (m)** (`1 unit = 1000 mm`) để giữ độ chính xác floating-point, shadow map và điều khiển camera tối ưu.
- Hằng số chuyển đổi `MM_TO_M = 0.001` nằm tập trung tại `src/utils/units.ts`.

## 3. Cơ chế Live Update & Chống mất dữ liệu
1. Khi người dùng thao tác trên web (kéo thả, xoay, đổi kích thước, thêm/xóa), Zustand store cập nhật ngay lập tức, đẩy snapshot vào Undo stack, và gửi `PUT /api/...` (debounce 350ms hoặc lưu ngay khi nhấn Save) kèm `clientId`.
2. Local Node.js API ghi file JSON một cách an toàn (atomic write) và đánh dấu tạm thời thời điểm tự ghi (`selfWriteTimestamps`) để không phát ngược SSE cho chính thao tác vừa lưu.
3. Khi AI Agent hoặc công cụ bên ngoài sửa trực tiếp file trong `data/`, Chokidar phát hiện sự kiện `change`/`add`/`unlink` và broadcast sự kiện SSE `data-changed` tới toàn bộ client đang mở.
4. Frontend nhận `data-changed` -> tự động fetch dữ liệu mới từ API và đồng bộ lại scene 3D mà không cần reload trang hay khởi động lại server.
