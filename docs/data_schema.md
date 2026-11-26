# Data Schema — Lab 3D Layout Planner

Tất cả kích thước và tọa độ được lưu theo đơn vị **milimét (`mm`)**. Góc xoay được lưu theo **độ (`deg`)**.

## Trạng thái xác minh kích thước (`VerificationStatus`)
- `"measured"`: Đã đo thực tế.
- `"estimated"`: Ước lượng tạm thời.
- `"unknown"`: Chưa xác định / placeholder.

---

## 1. `data/room.json`
```json
{
  "id": "lab-room-main",
  "name": "Phòng Lab Cơ Điện Tử (Placeholder)",
  "dimensionsMm": {
    "widthX": 8000,
    "depthZ": 6000,
    "heightY": 3200
  },
  "wallThicknessMm": 150,
  "gridSpacingMm": 500,
  "verificationStatus": "unknown",
  "notes": "Kích thước placeholder ban đầu, có thể chỉnh sửa trực tiếp.",
  "updatedAt": "2026-01-01T00:00:00.000Z"
}
```

## 2. `data/object_library.json`
Danh sách mẫu vật thể tham số (`ObjectTemplate[]`):
```json
{
  "version": "1.0.0",
  "updatedAt": "2026-01-01T00:00:00.000Z",
  "templates": [
    {
      "templateId": "tpl-workbench-std",
      "name": "Bàn thao tác kỹ thuật",
      "category": "workstation",
      "geometryType": "workbench",
      "defaultDimensionsMm": { "width": 1600, "depth": 800, "height": 850 },
      "defaultColor": "#475569",
      "description": "Bàn thao tác khung thép mặt gỗ/chống tĩnh điện có kệ dưới."
    }
  ]
}
```
Các `geometryType` hỗ trợ hiện tại: `workbench`, `table`, `cabinet`, `rack`, `equipment`, `chair`, `box`.

## 3. `data/inventory.json`
Danh mục tài sản/thiết bị thực tế đã được khai báo trong phòng lab (`InventoryItem[]`):
```json
{
  "version": "1.0.0",
  "updatedAt": "2026-01-01T00:00:00.000Z",
  "items": []
}
```

## 4. `data/layouts/<layoutId>.json`
```json
{
  "layoutId": "current_layout",
  "name": "Current Layout",
  "description": "Bố trí hiện trạng phòng lab.",
  "updatedAt": "2026-01-01T00:00:00.000Z",
  "zones": [
    {
      "id": "zone-01",
      "name": "Khu vực lắp ráp",
      "color": "#38bdf8",
      "opacity": 0.22,
      "positionMm": { "x": 2000, "z": 2000 },
      "dimensionsMm": { "width": 3000, "depth": 2000 },
      "visible": true,
      "locked": false,
      "notes": ""
    }
  ],
  "objects": [
    {
      "id": "obj-001",
      "name": "Bàn thao tác #1",
      "type": "workbench",
      "templateId": "tpl-workbench-std",
      "category": "workstation",
      "dimensionsMm": { "width": 1600, "depth": 800, "height": 850 },
      "positionMm": { "x": 1500, "y": 0, "z": 1200 },
      "rotationDeg": { "x": 0, "y": 0, "z": 0 },
      "verificationStatus": "estimated",
      "color": "#475569",
      "zoneId": null,
      "locked": false,
      "visible": true,
      "notes": "",
      "updatedAt": "2026-01-01T00:00:00.000Z"
    }
  ]
}
```
