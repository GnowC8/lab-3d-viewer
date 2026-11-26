# Yêu cầu hệ thống — Lab 3D Layout Planner

## 1. Mục tiêu
Xây dựng ứng dụng web chạy local để mô hình hóa, quản lý và quy hoạch không gian phòng lab cơ điện tử bằng mô hình 3D tương tác, hỗ trợ cập nhật tăng dần (incremental modeling).

## 2. Yêu cầu chức năng (Phiên bản 1.0)
- **Không gian phòng 3D**: Khởi đầu bằng phòng hình chữ nhật trống với kích thước placeholder chỉnh sửa được (`widthX`, `depthZ`, `heightY` theo `mm`).
- **Hệ trục & Lưới tọa độ**: Lưới tọa độ theo mm/m có thể bật/tắt, hệ trục XYZ rõ ràng tại gốc `(0,0,0)`.
- **Điều khiển Camera**: Xoay tự do (Orbit), Zoom, Pan; chuyển đổi giữa **Perspective View** và **Top View**; Reset View.
- **Thao tác vật thể**:
  - Chọn vật thể trực tiếp trong 3D Viewport hoặc từ Object Explorer.
  - Kéo thả / di chuyển (TransformControls Translate & grid snap).
  - Xoay vật thể (TransformControls Rotate & nút xoay nhanh 90°).
  - Thêm mới từ thư viện vật thể tham số, nhân bản (Duplicate), xóa (Delete).
  - Chỉnh sửa kích thước (`width`, `depth`, `height` theo `mm`), vị trí, góc xoay, màu sắc, trạng thái xác minh kích thước.
- **Phân vùng không gian làm việc (Workspace Zones)**: Tạo, chỉnh sửa vị trí/kích thước/màu sắc/tên vùng chức năng trên mặt sàn, gán vật thể vào vùng.
- **Quản lý Layout & Dữ liệu**:
  - Lưu trực tiếp thay đổi từ web về file JSON qua Local Node.js API.
  - Mở / chuyển đổi nhiều phương án layout (`current_layout`, `proposed_layout_01`, ...).
  - Undo / Redo nhiều bước (`Ctrl+Z`, `Ctrl+Y`).
  - Import / Export JSON.
- **Live Update**: Tự động phản ánh thay đổi khi Agent chỉnh sửa file JSON hoặc source code mà không cần khởi động lại server và không làm mất dữ liệu người dùng vừa chỉnh sửa trên web.

## 3. Yêu cầu giao diện
Phong cách phần mềm kỹ thuật gọn gàng:
1. Top Toolbar
2. Object Explorer (trái)
3. 3D Viewport (giữa)
4. Properties Panel (phải)
5. Status Bar (dưới cùng)

## 4. Nguyên tắc dữ liệu
- Đơn vị chuẩn: `mm`.
- Phân biệt rõ trạng thái xác minh kích thước: `measured`, `estimated`, `unknown`.
- Không tự suy diễn kích thước thực tế phòng lab.
