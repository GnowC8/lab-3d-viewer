# Data Schema — Lab 3D Layout Planner

Tất cả kích thước và tọa độ được lưu theo đơn vị **milimét (`mm`)**. Góc xoay được lưu theo **độ (`deg`)**.

## Trạng thái xác minh kích thước (`VerificationStatus`)
- `"measured"`: Đã đo thực tế.
- `"estimated"`: Ước lượng tạm thời.
- `"unknown"`: Chưa xác định / placeholder.

---

## 1. `data/room.json`
Hỗ trợ cả hình chữ nhật (`shapeType: "rectangle"`) và đa giác (`shapeType: "polygon"`) thông qua `footprintPolygonMm`, `cutouts`, `doors`, `tileGridMm`, `dimensionVerification`:
```json
{
  "id": "lab-room-main",
  "name": "Mechatronics Lab (Survey Update 01)",
  "shapeType": "polygon",
  "dimensionsMm": {
    "widthX": 9850,
    "depthZ": 8650,
    "heightY": 3200
  },
  "entranceSide": "left",
  "tileGridMm": {
    "tileSizeMm": 600,
    "tilesCountX": 16,
    "tilesCountZ": 14,
    "borderXMm": 250,
    "borderZMm": 250
  },
  "footprintPolygonMm": [
    { "x": 0, "z": 0 },
    { "x": 9850, "z": 0 },
    { "x": 9850, "z": 7880 },
    { "x": 8850, "z": 7880 },
    { "x": 8850, "z": 8650 },
    { "x": 770, "z": 8650 },
    { "x": 770, "z": 6980 },
    { "x": 0, "z": 6980 }
  ],
  "cutouts": [
    {
      "id": "cutout-left",
      "name": "Left Corner Cutout",
      "corner": "front-left",
      "sizeXMm": 770,
      "sizeZMm": 1670,
      "verificationStatus": "estimated"
    },
    {
      "id": "cutout-right",
      "name": "Right Corner Cutout",
      "corner": "front-right",
      "sizeXMm": 1000,
      "sizeZMm": 770,
      "verificationStatus": "estimated"
    }
  ],
  "doors": [
    {
      "id": "door-main-temp",
      "name": "Main Door (Temporary)",
      "wall": "left",
      "positionAlongWallMm": 3490,
      "widthMm": 1000,
      "verificationStatus": "unknown"
    }
  ],
  "dimensionVerification": {
    "widthX": "estimated",
    "depthZ": "estimated",
    "heightY": "unknown",
    "cutouts": "estimated"
  },
  "wallThicknessMm": 150,
  "gridSpacingMm": 600,
  "verificationStatus": "estimated",
  "notes": "",
  "updatedAt": "2026-11-26T06:49:00.000Z"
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
