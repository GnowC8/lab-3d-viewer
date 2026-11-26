# AGENTS.md — Quy tắc làm việc cho dự án Lab 3D Layout Planner

Tài liệu này quy định các nguyên tắc bắt buộc khi AI Agent hỗ trợ phát triển và cập nhật dữ liệu cho dự án **Lab 3D Layout Planner**.

## 1. Quy trình mô hình hóa tăng dần (Incremental Modeling Workflow)

Khi người dùng cung cấp thông tin hoặc hình ảnh mới về phòng lab, thiết bị hoặc nội thất:

1. **Phân tích** thông tin, kích thước và hình ảnh được cung cấp.
2. **Xác định** loại vật thể (hoặc cập nhật thông số phòng / phân vùng).
3. **Tạo hoặc cập nhật** mẫu vật thể tham số trong `data/object_library.json` (và bộ renderer trong `src/components/scene/ParametricObject.tsx` nếu cần hình dạng mới).
4. **Cập nhật** dữ liệu JSON trong `data/room.json`, `data/inventory.json`, và/hoặc `data/layouts/current_layout.json`.
5. **Xác nhận** ứng dụng đang chạy tự động cập nhật hiển thị qua cơ chế SSE file watcher.
6. **Kiểm tra** kết quả trên trình duyệt (nếu trình duyệt khả dụng).
7. **Ghi nhận** mọi thay đổi vào `docs/change_log.md`.

## 2. Nguyên tắc bảo toàn dữ liệu

- **KHÔNG** xây dựng lại toàn bộ ứng dụng khi chỉ cần bổ sung vật thể, phân vùng hoặc cập nhật kích thước.
- **KHÔNG** xóa hoặc ghi đè các vật thể/phân vùng đã khai báo trước đó trừ khi người dùng yêu cầu rõ ràng.
- **LUÔN** đọc lại file JSON mới nhất trên đĩa trước khi chỉnh sửa để không làm mất các thay đổi người dùng vừa kéo thả trên trình duyệt web.
- **KHÔNG** tự ý coi kích thước ước lượng là kích thước thực tế. Mọi đối tượng và phòng phải có trường `verificationStatus` chính xác:
  - `measured`: Đã đo thực tế bởi người dùng.
  - `estimated`: Ước lượng tạm thời từ ảnh hoặc mô tả.
  - `unknown`: Chưa có số liệu / placeholder.

## 3. Đơn vị và Hệ tọa độ

- **Đơn vị lưu trữ chuẩn**: milimét (`mm`) cho tất cả kích thước (`dimensionsMm`) và tọa độ (`positionMm`).
- **Đơn vị góc xoay**: độ (`deg`), lưu trong `rotationDeg`.
- **Hệ tọa độ**:
  - Gốc `(0, 0, 0)` tại góc sau-trái trên mặt sàn.
  - Trục `+X`: sang phải (chiều rộng phòng `widthX`).
  - Trục `+Y`: hướng lên trên (chiều cao phòng `heightY`, `Y = 0` là mặt sàn).
  - Trục `+Z`: hướng ra phía trước (chiều sâu phòng `depthZ`).
  - Với vật thể: `positionMm.x` và `positionMm.z` là tâm mặt đáy, `positionMm.y` là độ cao mặt đáy so với sàn.

## 4. Kiến trúc dữ liệu

- Dữ liệu nằm hoàn toàn trong thư mục `data/`, tách biệt khỏi mã nguồn `src/`.
- Tham khảo schema chi tiết tại `docs/data_schema.md` trước khi thêm/sửa dữ liệu JSON.
- Không hardcode danh sách vật thể thực tế vào trong React components.
