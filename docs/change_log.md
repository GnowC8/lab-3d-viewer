# Change Log — Lab 3D Layout Planner

Mọi thay đổi về kiến trúc, dữ liệu phòng lab, thư viện vật thể và layout đều được ghi nhận tại đây.

## [1.31.1] - 2026-12-01 (Custom UV Face Texture Support for Rocketbox Humans)
### Added
- **Custom UV Face Texture (`HumanInstanceMesh.tsx`, `public/assets/humans/avatars/member_face_01.jpg`, `data/members.json`)**:
  - Hỗ trợ gán `member.faceTexture` (ảnh UV PNG/JPG hoặc Data URL) lên material `*_head` (ví dụ `m008_head`) của model Rocketbox với `flipY = false`, `SRGBColorSpace`.
  - Tạo bản texture UV `member_face_01.jpg` từ ảnh chân dung thành viên theo đúng bố cục UV của `m008_head` (giữ nguyên tóc, tai, cổ và hốc mắt 3D) và gán mẫu cho thành viên `M_02` (`P01`).

## [1.31.0] - 2026-12-01 (Microsoft Rocketbox / CodeLove Human Asset Integration)
### Added
- **Human Assets (`public/assets/humans/`)**:
  - Tải trực tiếp `business-male-02.glb` (756 KB, 7,448 tris, 80 joints `Bip01`), `business-male-01.glb` (792 KB, 7,435 tris) kèm `preview.webp`, `metadata.json` và 7 file animation Rocketbox (`m_idle_neutral_01.glb`, `m_idle_look_around_01.glb`, `m_walk_neutral_01.glb`, `m_gestic_talk_neutral_01.glb`, `m_gestic_thoughtful_01.glb`, `m_wave_01.glb`, `m_run_neutral_01.glb`) từ CodeLove (`models.codelove.in`).
  - Lưu trữ `MICROSOFT_ROCKETBOX_MIT_LICENSE.txt` và `ATTRIBUTION.md` trong `public/assets/humans/licenses/`.
- **Human Asset Library & Animation Retargeting (`src/modules/human/human.registry.ts`)**:
  - Xây dựng `HUMAN_ASSET_LIBRARY`, `ROCKETBOX_ANIMATION_URLS`, `loadRocketboxClip()` (với `MeshoptDecoder`) và `bindClipToSkeleton()` tự động chuẩn hóa tên bone `Bip01_*` -> `Bip01 *` và tách chuyển động gốc X/Z.
### Changed
- **`HumanInstanceMesh.tsx`, `HumanPropertiesSection.tsx`, `members.json`**: Tự động nhận diện skeleton `Bip01`, chuẩn hóa chân chạm sàn (`Y = 0`) theo `Box3` thực tế, scale đồng đều theo chiều cao, tích hợp Live Mode + cross-fade mượt (`Idle`, `Walk`, `Talk`), và bổ sung dropdown chọn **3D Model Asset (Human Library)** trong Properties Panel.

## [1.30.0] - 2026-12-01 (Auto-Rigged Office Human Model Integration)
### Changed
- **`scripts/rig_office_human_glb.mjs` & `assets/characters/lab_member_base.glb`**: Tự động gắn bộ xương 19 bones chuẩn (`Hips`, `Spine`, `Chest`, `Neck`, `Head`, `Left/RightShoulder`, `UpperArm`, `Forearm`, `Hand`, `Thigh`, `Shin`, `Foot`) và smooth skin weights tại các khớp vai, khuỷu tay, hông, đầu gối, cổ chân cho toàn bộ 77 mesh chi tiết từ `human_office_male_v01.glb`, đồng thời map material `HumanShirt`, `HumanTrousers`, `HumanShoes` để giữ khả năng đổi màu trang phục theo từng thành viên và chạy đầy đủ animation đứng/ngồi/đi/vận hành máy.

## [1.29.1] - 2026-12-01 (Steel Workbench Lower H-Frame Update)
### Changed
- **`steel_workbench` (`Bàn thí nghiệm khung thép xanh`)**:
  - Cập nhật `SteelWorkbenchBody` trong `src/components/scene/ParametricObject.tsx`: bỏ tấm ngăn chứa dụng cụ phía dưới, thay khung giằng dưới thành dạng chữ H gồm 2 thanh ngang ở 2 bên hông và 1 thanh thép dọc theo bàn ở chính giữa (`z = 0`).
  - Cập nhật mô tả tương ứng trong `data/object_library.json`.

## [1.29.0] - 2026-12-01 (Oil-Free Air Compressor Parametric Component)
### Added
- **`oil_free_air_compressor` (`Máy nén khí không dầu (60×30×60 cm)`)**:
  - Thêm `OilFreeAirCompressorBody` trong `src/components/scene/ParametricObject.tsx` và `GeometryType` trong `src/types/lab.ts` (`600 × 300 × 600 mm`, pivot đáy) gồm bình khí nén đỏ nằm ngang, tay kéo chữ U, 2 bánh xe sau, 2 chân đế cao su trước, cụm motor nhôm + 2 đầu xi-lanh tản nhiệt đen + 2 thanh nối inox + lọc gió đỉnh + ống dây bện inox + hộp rơ-le áp suất kèm đồng hồ & khớp nối nhanh.
  - Thêm mẫu `oil_free_air_compressor` vào `data/object_library.json` để kéo thả vào layout.

## [1.28.0] - 2026-12-01 (Clean Default Viewer UI for GitHub Pages)
### Changed
- **Viewer Header (`ViewerApp.tsx`, `deploy_viewer_pages.mjs`, `TopToolbar.tsx`)**: Rút gọn tiêu đề mặc định thành **`Mechatronics Lab`**, ẩn thông tin hậu tố layout, version và ngày export trên thanh trên cùng.
- **Viewport Overlays (`Viewport3D.tsx`)**: Ở chế độ Read-Only Viewer (`viewerMode`), ẩn dải pill trạng thái góc trên trái (`View / Mode / Snap`) và dòng hướng dẫn góc dưới trái (`LMB: Orbit...`).
- **Default Labels (`useLabStore.ts`, `deploy_viewer_pages.mjs`, `TopToolbar.tsx`)**: Đặt mặc định **`Labels` tắt (`defaultAnnotationVisibility: false`)** và ẩn trục tọa độ (`showAxes: false`) khi mở đường link Viewer.

## [1.27.0] - 2026-12-01 (Reusable Object-Oriented Human Module)
### Added
- **Base Human Model (`assets/characters/lab_member_base.glb`)**: tạo bởi `scripts/generate_base_human_glb.mjs` với tỷ lệ tự nhiên (`1700 mm`, ~`70 kg`, tóc đen ngắn, áo trắng, quần đen, giày đen), bộ xương humanoid 19 bones và `SkinnedMesh`.
- **OOP Human Data Model** (`src/types/lab.ts`, `data/members.json`, `server/index.ts`, `src/services/api.ts`): tách riêng `MemberProfile`, `HumanInstance`, `BehaviorDefinition`, `InteractionAnchor` và API `/api/members`.
- **Shared Behavior Registry & Animations** (`src/human/behaviorRegistry.ts`): 9 hành vi dùng chung (`standing`, `walking`, `sitting`, `computer_working`, `machine_operating`, `presenting`, `observing`, `discussing`, `inspecting`) với `AnimationMixer`, `SkeletonUtils.clone` và cross-fade mượt; giữ đúng tư thế tĩnh khi Live Demo OFF và chạy animation/waypoint khi Live Demo ON.
- **Interaction Anchors** (`src/human/interactionAnchors.ts`): `seat`, `operator`, `keyboard`, `control_panel`, `presentation`, `observation` tự động cập nhật vị trí/hướng nhân vật khi thiết bị liên kết di chuyển hoặc xoay.
- **UI & Context Menu** (`ObjectExplorer.tsx` tab **Members**, `HumanPropertiesSection.tsx`, `HumanContextMenu.tsx`, `HumanInstanceMesh.tsx`): quản lý Member Library (kèm upload avatar cục bộ), đặt/sửa Human Instance, menu chuột phải (Edit Properties, Move/Rotate, Lock Position, Set Animation, Assign Target Object, Duplicate, Hide, Delete).

## [1.26.0] - 2026-12-01 (Model Inspector / Isolate View & Right-Click Context Menu)
### Added
- **Right-Click Context Menu (`ParametricObject.tsx`, `Viewport3D.tsx`)**: Kích chuột phải vào bất kỳ vật thể 3D nào trong phòng lab để mở menu ngữ cảnh gồm: **Inspect Model (Isolate View)**, Move (`W`), Rotate (`E`), Rotate +90° (`R`), Duplicate, Delete.
- **Model Inspector / Isolate View (`Viewport3D.tsx`, `useLabStore.ts`)**:
  - Ẩn tạm thời phòng lab, các vật thể khác và phân vùng (không thay đổi dữ liệu `data/layouts/current_layout.json`), đưa model được chọn về tâm `(0, 0, 0)` trên sàn studio riêng.
  - Thanh góc nhìn hình chiếu nhanh: **Iso**, **Front**, **Rear**, **Left**, **Right**, **Top**.
  - Hiển thị khung bao & kích thước **Width (X) / Depth (Z) / Height (Y)** (mm), thông số kỹ thuật (`Model Specifications`), nút bật/tắt **Dimensions** và **Live Demo** (xem hoạt động quay cánh/đảo gió, chuyển động máy...), thoát bằng nút **Back to Lab** hoặc phím `Esc`.

## [1.25.0] - 2026-12-01 (Rebuild Vinawind Standing Fan — Realistic 3D Model)
### Changed
- Xây dựng lại hoàn toàn model quạt đứng **`vinawind_standing_fan`** (**Vinawind Standing Fan**, `450 × 400 × 1300 mm`, pivot đáy) thay thế geometry quạt cũ trong `ParametricObject.tsx` và `object_library.json` (giữ nguyên toàn bộ ID, vị trí, góc xoay và inventory của các quạt hiện có):
  - `FanGuard`: Lồng trước & sau có độ cong vòm, sử dụng `InstancedMesh` cho `216` nan thép đen mảnh (`108` mỗi mặt trong 1 draw call), vòng thép đồng tâm, vành ngoài và đĩa tâm logo **VINAWIND** vàng.
  - `FanBlades`: 3 cánh nhựa đỏ cam (`#E84A27`) biên dạng cong khí động học có độ xoắn.
  - `MotorHousing` & `OscillationHead`: Vỏ động cơ bo tròn, khe thông gió sau, nút đảo gió trên, khớp chỉnh nghiêng.
  - `SupportingColumn` & `ControlPanel`: Thân đen, ống inox tăng giảm chiều cao, vòng khóa đen, cụm 4 nút bấm dưới đầu quạt.
  - `FanBase`: Đế tròn thấp bo vành với 6 gân hướng tâm có khoảng rỗng thực tế.
  - Tương thích chế độ **Live Demo** (`liveMode`): quay cánh liên tục + đảo đầu ±45°, trở về trạng thái tĩnh khi tắt Live Demo.

## [1.24.0] - 2026-12-01 (Electrical Control Cabinet — Open-Door 600×250×750 mm)
### Added
- Tạo thành phần 3D tham số `ElectricalControlCabinetBody` (`src/components/scene/ElectricalControlCabinet.tsx`) gồm 10 subcomponent tái sử dụng: vỏ tủ thép sơn tĩnh điện `#E4E5E0` (4 chân đế, lỗ thông gió đỉnh, knockout đáy + bó cáp), cánh cửa bản lề trái mở ~100° kèm 4 module điều khiển + 2 giắc tròn + ống ruột gà, ổ cắm xanh + nút nhấn bên hông phải, và 3 tầng DIN rail + máng dây xám bên trong (2 bộ nguồn tổ ong, cầu đấu, 4 MCB trắng, driver tản nhiệt nhôm + quạt, 3 relay trong suốt, PCB xanh lá, PLC xám và hệ thống dây đỏ/xanh/vàng/xanh-vàng/đen).
- Đăng ký `electrical_control_cabinet` (`Electrical Control Cabinet (Open Door)`, `600 × 250 × 750 mm`) vào `data/object_library.json` và `src/types/lab.ts` (chưa đặt vào `current_layout.json`).

## [1.23.0] - 2026-12-01 (Spindle Test Rig — 1000×500×850 mm)
### Added
- Chuyển đổi chính xác mô hình từ `build_spindle.py` / `spindle_test_rig_v01.glb` sang Three.js Y-up (`spindleTestRigGeometry.ts`, `SpindleTestRigBody` trong `ParametricObject.tsx`), gộp mesh theo 6 vật liệu (`steel`, `cover`, `dark`, `silver`, `blue`, `yellow`) chỉ còn 8 draw calls (bao gồm pulley quay trong chế độ **Live**).
- Đăng ký `spindle_test_rig` (`Spindle Test Rig`, `1000 × 500 × 850 mm`, ground pivot tại tâm đáy) vào `data/object_library.json` và `SR01` vào `data/inventory.json` (chưa đặt vào `current_layout.json`).

## [1.22.1] - 2026-12-01 (Air Compressor Dimensions Update)
### Changed
- Cập nhật kích thước bao của `air_compressor` (`AC01` — Máy nén khí) thành `1400 × 500 × 900 mm` (`140 × 50 × 90 cm`, `estimated`) trong `data/object_library.json` và `data/inventory.json`.

## [1.22.0] - 2026-12-01 (Air Compressor — Máy nén khí)
### Added
- Dựng mẫu tham số **`air_compressor`** (**Máy nén khí (Air Compressor)**, kích thước ước lượng từ ảnh theo gạch nền `600 mm`: `1150 × 460 × 850 mm`, `verificationStatus: "estimated"`):
  - Bình khí ngang màu cam đất (`#C86452`) có nắp chỏm cầu, 2 bánh xe sau + chân đỡ trước, tay đẩy uốn cong có bọc cao su đen.
  - Đầu nén tản nhiệt (`#8E969E`), động cơ kéo (`#64748B`), lồng bảo vệ dây đai (`#24292E`), cụm chỉnh áp + đồng hồ áp suất và cuộn dây hơi màu vàng (`#EAB308`).
- Đăng ký vào `data/object_library.json` (`air_compressor`) và `data/inventory.json` (`AC01`, `estimated`).

## [1.21.0] - 2026-12-01 (CNC Laser Machine — Enclosed Slanted Housing)
### Added
- Bổ sung mẫu **`cnc_laser_enclosure`** (**CNC Laser Machine (1750×1400)**, danh mục `equipment`, kích thước đo thực tế `1750 × 1400 × 1300 mm`, màu vỏ `#C8CBC6`) vào `data/object_library.json` và `src/types/lab.ts`.
- Bổ sung bộ renderer tham số `CncLaserEnclosureBody` trong `src/components/scene/ParametricObject.tsx`: vỏ buồng thép vát chéo mặt trước, khoang thao tác mở, bàn nhôm định hình + ray trượt tuyến tính bên trong, cụm trục X/Z gắn đầu cắt và chuyển động chạy laser khi bật chế độ **Live**.

## [1.20.0] - 2026-11-30 (Interactive Doors, Live CNC/TV/Laptops, Lab People & Hover Highlight)
### Added
- **Cửa ra vào tương tác (`D01`, `D02`)** ([RoomEnclosure.tsx](file:///d:/lab-layout-planner/src/components/scene/RoomEnclosure.tsx)): click vào cửa để đóng/mở xoay bản lề mượt mà (~83° vào trong phòng), hỗ trợ hover highlight và tooltip.
- **Chế độ Live Demo (`liveMode`)** ([useLabStore.ts](file:///d:/lab-layout-planner/src/store/useLabStore.ts), [ParametricObject.tsx](file:///d:/lab-layout-planner/src/components/scene/ParametricObject.tsx), [LabPeopleLayer.tsx](file:///d:/lab-layout-planner/src/components/scene/LabPeopleLayer.tsx)):
  - **CNC `M01` đang chạy**: trục chính (spindle carriage) di chuyển tịnh tiến qua lại, mũi dao xoay và đèn trạng thái xanh nhấp nháy.
  - **Màn hình TV `TV01`**: hiển thị giao diện **MECHATRONICS LAB — LIVE MONITOR** (thông số CNC, trạng thái Zone, lưới sàn) phát sáng nhẹ.
  - **Nhân sự & Laptop trong Lab**: hiển thị người ngồi làm việc trên ghế gấp xanh với laptop phát sáng trên bàn và kỹ thuật viên đứng quan sát máy CNC (không ảnh hưởng dữ liệu JSON hay `DIM`).
  - Bổ sung nút bật/tắt **Live** trên cả Designer Toolbar (`TopToolbar.tsx`) và Read-Only Viewer (`ViewerApp.tsx`).
- **Hover Highlight & Tooltip** ([ParametricObject.tsx](file:///d:/lab-layout-planner/src/components/scene/ParametricObject.tsx)): rê chuột qua vật thể tự sáng viền và hiện tên + kích thước.

## [1.19.0] - 2026-11-26 (Standalone 3D Layout Viewer & Single-File HTML Export)
### Added
- **Read-only 3D Viewer Mode** (`src/viewer/ViewerApp.tsx`, `src/viewer/main.tsx`, `vite.viewer.config.ts`):
  - Tái sử dụng trực tiếp 3D rendering engine (`Viewport3D`, `RoomEnclosure`, `ParametricObject`, `WorkspaceZoneMesh`, `DimensionOverlays`) với cờ `viewerMode: true` trong `useLabStore.ts`.
  - Vô hiệu hóa toàn bộ thao tác chỉnh sửa (Move/Rotate gizmos, vertex handles, Delete, Save, Designer panels, Object Library).
  - Giao diện tối giản ưu tiên viewport với Toolbar (`3D`, `Top`, `Reset View`, `DIM`, `Zones`, `Labels`, `Fullscreen`) và popup thông tin Object/Zone có thể đóng lại, hỗ trợ tiếng Việt Unicode.
- **Single-File HTML Export (`lab_layout_viewer.html`)** (`server/index.ts`, `src/services/api.ts`, `TopToolbar.tsx`):
  - Build viewer thành IIFE bundle (`dist-viewer/viewer.iife.js` + `viewer.css`) để chạy trực tiếp qua `file://` trên Chrome/Edge không cần Internet, Node.js hay localhost.
  - Endpoint `POST /api/export-viewer` nhúng toàn bộ `room`, `layout`, `config`, CSS, IIFE JS và các file `.glb` (dạng base64 data URI) vào một file HTML duy nhất.
  - Bổ sung nút **Export HTML** và hộp thoại cấu hình xuất (Project Title, Layout Version, Export Date, Default Camera View, Default Zone Visibility, Default Annotation Visibility, Enable Measurement, Include Object Information, Include Zone Description).

## [1.18.0] - 2026-11-26 (Functional Zone Management)
### Added
- **Zone Data Model & Geometry** ([lab.ts](file:///d:/lab-layout-planner/src/types/lab.ts), [zoneGeometry.ts](file:///d:/lab-layout-planner/src/utils/zoneGeometry.ts)):
  - Mở rộng `WorkspaceZone` hỗ trợ cả `rectangle` và `polygon` (hình chữ L, đa giác bất kỳ), `type`, `description`, `rotationDeg`, `verticesMm`, `boundaryColor/Width/Style`, `annotationStyle/Position/Height`, `calloutAnchorMm`, `pinAnnotation`, `showFill/Boundary/Label/Description`.
  - Tính diện tích (`m²`, công thức Shoelace), chu vi (`m`), bounding box, kiểm tra tự giao nhau (`isPolygonSelfIntersecting`), và snap vào grid / wall / object edge (`snapPointToGridAndObjectsMm`).
- **Zone Creation & Floor Overlay Rendering** ([WorkspaceZoneMesh.tsx](file:///d:/lab-layout-planner/src/components/scene/WorkspaceZoneMesh.tsx), [ZoneCreationOverlay.tsx](file:///d:/lab-layout-planner/src/components/scene/ZoneCreationOverlay.tsx), [Viewport3D.tsx](file:///d:/lab-layout-planner/src/components/scene/Viewport3D.tsx)):
  - Công cụ tạo **Rectangle Zone** (chuyển Top View, kéo hai góc, hiển thị kích thước & diện tích realtime) và **Polygon Zone** (click từng điểm, hỗ trợ snap, Double-click/Enter hoàn thành, Esc hủy, kiểm tra không tự giao nhau).
  - Render overlay bán trong suốt trên mặt sàn (`opacity` mặc định `20%`, `polygonOffset`, `depthWrite: false`), đường viền `solid`/`dashed`, không cản trở việc chọn/di chuyển object khi ở Object Mode, hỗ trợ Move, Rotate, Resize và chỉnh sửa/thêm/xóa vertex khi ở Zone Mode.
- **Zone Manager, Properties, Annotations, View Modes & Legend** ([ObjectExplorer.tsx](file:///d:/lab-layout-planner/src/components/ui/ObjectExplorer.tsx), [PropertiesPanel.tsx](file:///d:/lab-layout-planner/src/components/ui/PropertiesPanel.tsx), [TopToolbar.tsx](file:///d:/lab-layout-planner/src/components/ui/TopToolbar.tsx), [useLabStore.ts](file:///d:/lab-layout-planner/src/store/useLabStore.ts)):
  - Tab **Zones** (Zone Manager) với Zone ID, tên, màu, diện tích (`m²`), ẩn/hiện, khóa/mở khóa, context menu (`Focus Camera`, `Duplicate`, `Hide/Show`, `Lock/Unlock`, `Delete`).
  - **Zone Properties** đầy đủ 5 nhóm: General, Geometry (kèm Vertex Editor), Appearance, Annotation (`Floating Label`, `Floor Label`, `Callout Note` hỗ trợ Unicode tiếng Việt & đường chỉ dẫn), State & Actions.
  - Menu **Zones** trên Toolbar tích hợp **Clean View**, **Zone Overview**, **Zone Detail**, **Selected Zone**, các toggle độc lập (`Zone Fill`, `Zone Boundary`, `Zone Name`, `Zone Description`, `Zone Legend`), và **Zone Legend** tương tác trên viewport.
  - Tích hợp đầy đủ Undo/Redo, Save/Load, Import/Export và tương thích ngược với layout cũ.

## [1.17.0] - 2026-11-26 (Dimension Tool, Smart Distance, Smart Alignment & Editable Distance)
### Added
- **Dimension Tool (`DIM`)** (`TopToolbar.tsx`, `Viewport3D.tsx`, `DimensionOverlays.tsx`):
  - Hỗ trợ 5 chế độ: `Linear`, `Aligned`, `Object`, `Clearance`, `Wall`.
  - Hỗ trợ snap vào Corner, Edge, Midpoint, Center và Wall boundary.
  - Lưu persistent dimensions trong `layout.dimensions` (`data/layouts/*.json`), tự động cập nhật khi object liên kết thay đổi vị trí, góc xoay hoặc kích thước.
- **Smart Distance & Editable Distance** (`src/utils/geometryMath.ts`, `DimensionOverlays.tsx`):
  - Tính khoảng hở theo 4 hướng từ biên vật thể (OBB cho vật thể xoay) đến vật thể gần nhất hoặc biên tường polygon thực tế (bao gồm vùng cutout).
  - Cập nhật realtime ở 60fps trong quá trình kéo (`liveDragPreview`) mà không rebuild geometry.
  - Click trực tiếp vào giá trị khoảng cách (`mm`) để nhập giá trị mong muốn; kiểm tra collision và giới hạn polygon phòng trước khi xác nhận, giữ nguyên vật thể tham chiếu, rotation, kích thước và tích hợp Undo/Redo.
- **Smart Alignment & Object Snap**:
  - Đường căn chỉnh động (Edge, Center, Wall alignment) và Object Snap độc lập với Grid Snap trên Top Toolbar (`DIM`, `Smart Dist`, `Align`, `Obj Snap`, `Dims`).
  - Màu sắc chuẩn: động xanh dương (`#0284C7`), cố định trung tính (`#334155`), vi phạm collision đỏ (`#DC2626`).

## [1.16.0] - 2026-11-26 (Bowl Feeder Vision System, Double-Door Steel Cabinet & Group/Ungroup)
### Added
- Bổ sung hai Parametric Components vào `data/object_library.json`, `src/types/lab.ts` và `ParametricObject.tsx`:
  - **`bowl_feeder_vision_system`** (**Bowl Feeder Vision System**): phễu rung tròn inox (`Ø330 × 300 mm`) có đường xoắn trong, đế rung đen, giá đỡ nhôm định hình (`Stand H 650 mm`, `Arm 300 mm`, `Offset 350 mm`), camera công nghiệp (tùy chỉnh Position X/Y/Z, Rotation X/Y/Z, preset `Top-down View` / `Oblique View`, ẩn/hiện) và khay phôi tùy chọn; hỗ trợ Surface Mounting.
  - **`double_door_steel_cabinet`** (**Double-Door Steel Cabinet**): tủ thép đứng hai cánh (`450 + 450 × 450 × 1800 mm`, màu `#D4D3C8`), tay nắm & khóa cửa, chân đế thấp; hỗ trợ chỉnh độc lập độ rộng cánh trái/phải cho từng module và nhân module theo chiều ngang (`Module Count`).
- Bổ sung cơ chế **Group / Ungroup** (`groupId`) trong `useLabStore.ts` và `PropertiesPanel.tsx` để nhóm và di chuyển/xoay đồng bộ nhiều object hoặc tách nhóm độc lập.

## [1.15.0] - 2026-11-26 (Denford Micromill 2000, Denford MIRAC PC & Surface Mounting Attach/Detach)
### Added
- Bổ sung hai component CNC để bàn tham số vào `data/object_library.json` và `ParametricObject.tsx`:
  - **`cnc_micromill_2000`** (**Denford Micromill 2000**, `650 × 600 × 750 mm`): máy phay CNC đứng, vỏ trắng kem `#F4F1E8` mặt trước nghiêng, cửa kính xám trong suốt, trục chính đứng & bàn máy bên trong, panel điều khiển đen phía dưới với núm chỉnh & nút E-Stop đỏ.
  - **`cnc_mirac_pc`** (**Denford MIRAC PC**, `1000 × 600 × 650 mm`): máy tiện CNC ngang, vỏ trắng kem `#F4F1E8`, khoang điều khiển bên trái, cửa kính quan sát bên phải, mâm cặp/trục chính ngang & cụm dao bên trong, đế đen & nút E-Stop phía dưới bên phải.
- Nâng cấp hệ thống **Surface Mounting** (`src/utils/surfacePlacement.ts`, `useLabStore.ts`, `PropertiesPanel.tsx`):
  - Hỗ trợ `Snap to Surface` (tự động lấy cao độ mặt bàn), `Attach to Table` / `Detach` thông qua `parentObjectId`.
  - Khi di chuyển hoặc xoay bàn chủ (`parentObjectId`), các máy đã Attach tự động di chuyển và xoay theo tương ứng.
  - Tự động kiểm tra footprint của máy so với mặt bàn chủ và hiển thị cảnh báo ngay nếu vượt quá mép bàn (`Exceeds ... footprint by XX mm`).

## [1.14.0] - 2026-11-26 (IntegratedDeskBench Component)
### Added
- Bổ sung component **`IntegratedDeskBench`** (`geometryType: "integrated_desk_bench"`) vào `data/object_library.json`, `src/types/lab.ts` và `ParametricObject.tsx`:
  - Kích thước mặc định: Length `2100 mm`, Overall Depth `770 mm` (gồm cả bàn và ghế), Desk Height `750 mm`, Bench Height `450 mm`, Bench Depth `250 mm`, Wood Thickness `25 mm`.
  - Mặt bàn gỗ vàng nâu (`#D9B477`), ngăn để đồ dưới mặt bàn, ghế băng gỗ, liên kết thống nhất qua khung thép hộp xám bạc (`36 × 36 mm`) có thanh giằng ngang và thanh liên kết dưới sàn, không bị biến dạng tiết diện thép khi thay đổi kích thước.
  - Quản lý như một object thống nhất: hỗ trợ kéo trực tiếp từ Object Library vào 3D Viewport, chỉnh sửa toàn bộ thông số trong Properties Panel, Move, Rotate, Duplicate độc lập, Delete, Lock và lưu JSON.

## [1.13.0] - 2026-11-26 (Parametric Modular Cabinet — 330 mm Stackable Drawer Modules)
### Changed
- Nâng cấp `tpl-drawer-cabinet` (**Parametric Modular Cabinet**, `geometryType: "drawer_cabinet"`) thành tủ mô-đun xếp chồng theo chiều cao chuẩn `330 mm` mỗi ngăn (`Height = Drawer Count × 330 mm`):
  - Tái sử dụng chung `BoxGeometry` và PBR `MeshStandardMaterial` giữa các ngăn xếp chồng (`ModularCabinetBody` trong `ParametricObject.tsx`), giữ đáy tủ cố định khi thay đổi số ngăn/chiều cao.
  - Bổ sung nút tăng/giảm số ngăn `(+)` / `(-)`, nút chọn nhanh chiều rộng `470 mm` và `570 mm`, cho phép nhập tự do Width/Depth và tùy chỉnh màu sắc, hỗ trợ đầy đủ `Fix Dimensions`, `Axis Lock`, `Move`, `Rotate`, `Duplicate` độc lập và `Delete`.

## [1.12.0] - 2026-11-26 (Update Equipment Asset Library — Open-Frame CNC, Standing Fan, Desktop Monitor & Surface Placement)
### Added / Changed
- **CNC Machine (`cnc`)**: Nâng cấp hình học trong `ParametricObject.tsx` thành máy phay CNC 3 trục khung hở giữ nguyên bounding box `1000 × 900 × 1800 mm` và toàn bộ vị trí/ID các instance hiện có: tủ đế kem vàng `#D4C997` 2 cánh + chân máy, khung cổng trục hở, 2 thanh trượt trụ & vít me `#BFC5C9`, trục chính & dao cắt, bàn máy rãnh chữ T `#41474D` + ê-tô kẹp phôi, động cơ bước + xích dẫn cáp + chụp bụi xếp nếp `#25292D`.
- **Standing Fan (`fan_standing`)**: Tải từ nguồn CC0 `cdn.3dassets.dev`, chuẩn hóa `500 × 500 × 1450 mm`, loại bỏ animation, lưu tại `assets/equipment/fan_standing.glb` với lồng/thân/đế đen `#1E2226` và cánh cam `#E87924` (cho phép tùy chỉnh riêng `Blade Color` và `Body / Cage Color`).
- **Desktop Monitor (`monitor_desktop`)**: Lưu asset GLB tối ưu tại `assets/equipment/monitor_desktop.glb` (`540 × 220 × 450 mm`), màn hình đen 16:9 trạng thái tắt, trụ đứng & đế phẳng chữ nhật.
- **Surface Placement**: Hỗ trợ đặt và tự động bắt mặt bàn (`Snap onto Table Surface` + auto-detect khi kéo qua mặt bàn trong `Viewport3D.tsx`) cho `monitor_desktop`, giữ nguyên cao độ khi khóa trục `Y`.

## [1.11.1] - 2026-11-26 (Fix Desk Tabletop Material & Square Workbench Open Under-Frame)
### Fixed
- **Parametric Office Desk (`desk_parametric`)**: Loại bỏ toàn bộ texture vân gỗ/checker khỏi mặt bàn và các tấm vách; chuyển sang vật liệu PBR màu đặc đồng nhất (`metalness: 0`, `roughness: 0.55`), màu mặt bàn mặc định `#D9B477` đồng bộ với Square Workbench, giữ nguyên tùy chỉnh màu độc lập và toàn bộ khóa kích thước/trục.
- **Square Workbench (`workbench`, `1200 × 1200 × 750 mm`)**: Loại bỏ hoàn toàn tấm kệ dưới màu xám đậm, giữ nguyên 4 chân thép vuông, khung đỡ trực tiếp dưới mặt bàn và không gian rỗng bên dưới mặt bàn.

## [1.11.0] - 2026-11-26 (Parametric Desk — Custom Materials, Link Panel Colors & Material Caching)
### Changed
- Nâng cấp mục **Materials** trong `PropertiesPanel.tsx` cho `desk_parametric`:
  - Bổ sung Color Picker + ô nhập HEX (`#RRGGBB`) cho **Tabletop Color**, **Side Panel Color** và **Modesty Panel Color**.
  - Bổ sung tùy chọn **Link Panel Colors** (mặc định bật) để đồng bộ màu tấm yếm (`modestyPanelColor`) theo màu tấm hông (`sidePanelColor`).
  - Cập nhật 3 preset chuẩn: **Wooden Desk** (`#DFC18A` / `#CBA66D` / `#CBA66D`), **Green Desk** (`#D9B67B` / `#709B90` / `#709B90`), **Grey Desk** (`#D5D8DC` / `#505B64` / `#505B64`), giữ tương thích ngược với các preset cũ (`natural_wood`, `green_panel`, `grey_panel`).
- Tối ưu `ParametricDeskBody` trong `ParametricObject.tsx` với bộ nhớ đệm `getCachedDeskMaterial(...)` để tái sử dụng `MeshStandardMaterial` có cùng thuộc tính mà không mutate vật liệu dùng chung giữa các instance.
- Cập nhật `defaultMaterials` của `desk_parametric` trong `data/object_library.json`.

## [1.10.0] - 2026-11-26 (Parametric Office Desk & Dimension Lock)
### Added
- Bổ sung thành phần nội thất tham số tái sử dụng **`desk_parametric`** (**Parametric Office Desk**, mặc định `1400 × 700 × 750 mm`):
  - Mặt bàn dày `25 mm` vát cạnh nhẹ, hai tấm hông dày `18 mm` và tấm yếm trước dày `18 mm` cao ~`450 mm`, khoảng để chân thoáng, không ngăn kéo.
  - Hình học các tấm tính lại độc lập khi thay đổi Width/Depth/Height (giữ nguyên độ dày `25 mm` / `18 mm`, giữ pivot tại tâm mặt đáy `Y = 0`, cập nhật bounding box & selection outline).
- Bổ sung **Dimension Lock** (`dimensionLock?: { width, depth, height }`) độc lập với Translation Axis Lock và Rotate:
  - Nút khóa/mở khóa riêng cho Width (X), Depth (Z), Height (Y) kèm hai nút nhanh `Fix Dimensions` và `Unlock Dimensions`; mặc định khóa Height = `750 mm` cho `desk_parametric`.
  - Chặn thay đổi kích thước cho các chiều đang khóa ở tầng `useLabStore.updateObject` và vô hiệu hóa ô nhập tương ứng trong `PropertiesPanel.tsx`.
- Bổ sung **Material Presets** (`Natural Wood`, `Green Panel`, `Grey Panel`) và tùy chỉnh màu độc lập cho Tabletop, Side Panels và Modesty Panel, đồng bộ lưu/nạp JSON, Duplicate và Undo/Redo.

## [1.9.0] - 2026-11-26 (T02 Steel Laboratory Workbench)
### Added
- Bổ sung mẫu `steel_workbench` (`T02` — **Bàn thí nghiệm khung thép xanh**, danh mục `workbench`, kích thước `1550 × 850 × 870 mm`) vào `data/object_library.json` (chưa đặt tọa độ cố định trong layout, giữ nguyên vị trí các thiết bị đã xác nhận).
- Khai báo `MountingSurface` (`elevationMm: 870`, `boundsMm: 1550 × 850 mm`) và trường `parentObjectId` trong `src/types/lab.ts` + `useLabStore.ts` để tương thích với việc đặt thiết bị lên mặt bàn trong tương lai.
- Bổ sung bộ renderer tham số `SteelWorkbenchBody` trong `src/components/scene/ParametricObject.tsx`: khung thép hộp xanh (`#0869C8`), 4 chân bàn có bánh xe (`#45494C`), mặt bàn kim loại xám (`#B8BDC0`), 1 tầng chứa dụng cụ phía dưới và giữ không gian rỗng bên dưới mặt bàn; hỗ trợ đầy đủ Select, Move, Rotate, Duplicate, Delete và chỉnh sửa kích thước.

## [1.8.0] - 2026-11-26 (Object Translation Axis Lock)
### Added
- Bổ sung tính năng **Object Translation Axis Lock** cho từng vật thể:
  - Lưu trạng thái `axisLock?: { x, y, z }` trong `LabObject` (`src/types/lab.ts`), mặc định mở khóa tất cả trục cho dữ liệu cũ (tương thích ngược).
  - Thêm mục **Axis Lock** trong `PropertiesPanel.tsx` ngay dưới ô Position và trên Yaw Rotation gồm: `Lock X` (đỏ), `Lock Y` (xanh lá), `Lock Z` (xanh dương), chỉ báo `Allowed: ...`, nút nhanh `Lock to Floor (XZ)` và `Unlock All`.
  - Vô hiệu hóa ô nhập tọa độ thủ công cho trục đang khóa; đồng bộ trực tiếp `showX`, `showY`, `showZ` trên `TransformControls` (tự động ẩn cả tay cầm mặt phẳng liên quan), kẹp tọa độ ngay khi kéo (`onObjectChange`) và bảo toàn tọa độ khóa ở tầng `useLabStore.updateObject` (không bị snap hay reset `Y = 0`).
  - Không hạn chế xoay (`Rotate` / `+90°` / `-90°`), tích hợp Undo/Redo và tự động lưu/khôi phục từ layout JSON.

## [1.7.0] - 2026-11-26 (Reusable Large Wooden Worktable Asset)
### Added
- Tạo mẫu vật thể tái sử dụng `table_wooden_large` (**Large Wooden Worktable**, `125 × 245 × 76 cm` = `1250 × 2450 × 760 mm`) trong `ParametricObject.tsx`, `src/types/lab.ts` và đăng ký vào `data/object_library.json`:
  - Mặt bàn gỗ cao su ghép thanh màu mật ong bo góc và vát cạnh (`125 × 245 × 3 cm`), bề mặt trên ở đúng cao độ `76 cm` (`760 mm`) so với mặt sàn.
  - 4 chân thép vuông sơn xám nhạt (`5 × 5 × 73 cm`, lùi vào `8 cm` từ mép bàn) và khung giằng thép đỡ trực tiếp dưới mặt bàn (`4 × 4 cm`), không ngăn kéo/kệ phụ.
  - Tái sử dụng texture vân gỗ ghép thanh (`CanvasTexture`) và vật liệu PBR giữa các instance.

## [1.6.0] - 2026-11-26 (Reusable GLB Grey Office Desk Asset)
### Added
- Tạo và lưu asset GLB nhẹ, tái sử dụng tại `assets/furniture/desk_grey_panel.glb` (15.8 KB, `176` triangles, chuẩn hóa đúng bounding box `1250 × 760 × 750 mm` / `125 × 76 × 75 cm`, pivot tại tâm đáy `(0, 0, 0)`): mặt bàn laminate xám nhạt (`#D5D8DC`, `125 × 76 × 2.5 cm`), hai tấm hông đặc xám đậm (`#505B64`, `2.5 × 66 × 72.5 cm`, lùi vào `5 cm`), tấm yếm trước xám trung (`#69747E`, `110 × 1.8 × 35 cm`), các cạnh vát nhẹ (beveled) và vật liệu PBR semi-matte dùng chung.
- Bổ sung script sinh asset `scripts/generate_desk_grey_panel_glb.mjs`.
- Đăng ký `desk_grey_panel` (`Grey Office Desk`, danh mục `furniture`) trong `data/object_library.json`.

## [1.5.0] - 2026-11-26 (Reusable GLB Blue Folding Chair Asset)
### Added
- Tạo và lưu asset GLB nhẹ, tái sử dụng tại `assets/furniture/chair_blue_folding.glb` (414 KB, `6,864` triangles, chuẩn hóa đúng bounding box `600 × 600 × 900 mm`, pivot tại tâm đáy `(0, 0, 0)`): đệm ngồi & tựa lưng bo tròn màu xanh (`#1E5299`), khung thép ống mạ chrome uốn cong, chân đệm cao su đen, smooth shading & PBR materials.
- Bổ sung hỗ trợ nạp mô hình `glb_model` (`useGLTF` + clone độc lập cho duplicate/rotate/move/delete) trong `ParametricObject.tsx`, `src/types/lab.ts`, `useLabStore.ts` và static serving `/assets` trong `vite.config.ts` & `server/index.ts`.
- Đăng ký `tpl-chair-blue-folding` (`Blue Folding Chair (GLB)`) trong `data/object_library.json`.

## [1.4.0] - 2026-11-26 (Update 04 — Entrance Wall & Warm White Studio)
### Changed
- Mô hình hóa mảng tường cửa ra vào `X = 0` theo đúng góc nhìn từ bên trong phòng ra cửa (`-X`, trái → phải ứng với `Z` giảm từ `6980` → `0`):
  - Cửa trái `D01` (`1500 × 2300 mm`, `Z = 4800..6300`), cửa phải `D02` (`1500 × 2300 mm`, `Z = 0..1500` sát góc `P0`), cửa gỗ nâu hai cánh có ô kính đứng.
  - Bảng trắng cố định `WB01` (`2300 × 1650 mm`, `Z = 1900..4200`, `Y = 1100..2750 mm`), khung nhôm mặt trắng, cách `D01` 600 mm và cách `D02` 400 mm.
  - Ghi nhận sai lệch kích thước cạnh tường `P7–P0`: dài thực tế `6980 mm` so với tổng danh nghĩa `6900 mm` (dư `+80 mm` ở khoảng tường đầu bên trái `D01`, giữ nguyên kích thước cửa và bảng không co giãn).
- Bổ sung vật thể di chuyển `TV01` (`tv_stand`: TV `1200 × 800 mm`, tâm `Y = 1650 mm`, đặt trước chính giữa `WB01` tại `x = 450, z = 3050`, hướng màn hình `+X` vào trong phòng).
- Chuyển ánh sáng sang studio trắng ấm trung tính ~4000K (`#FFF6E8` / `#FFF5E4`), tường trắng tinh `#FFFFFF`, sàn kem nhạt `#F3EFE5` (giữ nguyên lưới gạch `600 × 600 mm` và 3 vật thể `T01`, `C01`, `M01`).
- Bổ sung góc nhìn nhanh `Door` trên Top Toolbar để quan sát trực diện từ trong phòng nhìn ra mảng tường cửa (`-X`).

## [1.3.0] - 2026-11-26 (Update 03 — Apply Confirmed Object Positions)
### Changed
- Cập nhật tọa độ đã xác nhận (quy đổi từ góc top-left footprint `(x, z)` sang tâm đáy `positionMm = (x + l/2, 0, z + w/2)`) cho 3 vật thể hiện có trong `data/layouts/current_layout.json` (không tạo trùng ID):
  - `T01` (`Bàn vuông`): `1200 × 1200 × 750 mm`, top-left `(900, 6200)` → center `(1500, 0, 6800)`, `#d9b477`, `verificationStatus: "measured"`, `positionVerificationStatus: "confirmed"`.
  - `C01` (`Tủ đồ`): `600 × 800 × 1400 mm`, top-left `(1000, 7500)` → center `(1300, 0, 7900)`, `#b7b9a5`, `verificationStatus: "estimated"`, `positionVerificationStatus: "confirmed"`.
  - `M01` (`CNC`): `1000 × 900 × 1800 mm`, top-left `(2550, 7400)` → center `(3050, 0, 7850)`, `#a6b8c5`, `verificationStatus: "estimated"`, `positionVerificationStatus: "confirmed"`.
- Đồng bộ `data/object_library.json`, `data/inventory.json` và bổ sung giá trị `confirmed` cho `positionVerificationStatus` trong `src/types/lab.ts` và `PropertiesPanel.tsx`.

## [1.2.0] - 2026-11-26 (Update 02 — Light Theme & Initial Equipment)
### Changed
- Chuyển toàn bộ UI (`src/styles/app.css`) và môi trường 3D (`Viewport3D.tsx`, `RoomEnclosure.tsx`, `ParametricObject.tsx`) sang **Light Theme** mô phỏng phòng lab thực tế:
  - UI background `#F5F7FA`, panels `#FFFFFF`, text `#334155`.
  - Sàn gạch `#F1EEE5`, đường ron `#C5C5BF`, tường `#F9F8F3`, kính cửa sổ màu xanh nhạt bán trong suốt (`#93C5FD`).
  - Ánh sáng trung tính daylight (`ambientLight`, `hemisphereLight`, `directionalLight`) giữ rõ đường biên vật thể và lưới gạch `600 × 600 mm`.
- Bổ sung bộ renderer tham số cho `drawer_cabinet` (tủ kim loại be `#BCBFB0` nhiều ngăn kéo) và `cnc` (khung công nghiệp xanh-xám, kính bảo vệ bán trong suốt, bảng điều khiển), nâng cấp `workbench` mặt gỗ `#D9B477` khung kim loại.
- Mở rộng trường `positionVerificationStatus` cho `LabObject` để phân biệt rõ kích thước đã khai báo (`measured`) với vị trí sơ bộ (`estimated`).
- Cập nhật `data/object_library.json`, `data/inventory.json` và `data/layouts/current_layout.json` với đúng 3 thiết bị ban đầu:
  - `T01` — Square Workbench (`1200 × 1200 × 750 mm`)
  - `C01` — Storage Cabinet (`800 × 600 × 1400 mm`)
  - `M01` — CNC Machine (`900 × 1000 × 1800 mm`)
  Bố trí sơ bộ liền kề nhau gần khu vực cửa sổ (`Z = 0`), mở khóa để kéo thả/xoay trực tiếp.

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
