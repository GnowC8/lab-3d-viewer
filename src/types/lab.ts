export type VerificationStatus = 'measured' | 'estimated' | 'unknown';
export type PositionVerificationStatus = 'confirmed' | 'measured' | 'estimated' | 'unknown';

export type GeometryType =
  | 'workbench'
  | 'steel_workbench'
  | 'table'
  | 'table_wooden_large'
  | 'desk_parametric'
  | 'integrated_desk_bench'
  | 'cabinet'
  | 'drawer_cabinet'
  | 'rack'
  | 'equipment'
  | 'cnc'
  | 'cnc_laser_enclosure'
  | 'cnc_micromill_2000'
  | 'cnc_mirac_pc'
  | 'bowl_feeder_vision_system'
  | 'spindle_test_rig'
  | 'double_door_steel_cabinet'
  | 'electrical_control_cabinet'
  | 'air_compressor'
  | 'oil_free_air_compressor'
  | 'vinawind_standing_fan'
  | 'tv_stand'
  | 'chair'
  | 'glb_model'
  | 'box';

export type ObjectCategory =
  | 'workstation'
  | 'workbench'
  | 'storage'
  | 'equipment'
  | 'furniture'
  | 'utility'
  | 'safety'
  | 'custom';

export interface Dimensions3DMm {
  width: number;
  depth: number;
  height: number;
}

export interface Vector3Mm {
  x: number;
  y: number;
  z: number;
}

export interface Rotation3Deg {
  x: number;
  y: number;
  z: number;
}

export interface AxisLockState {
  x: boolean;
  y: boolean;
  z: boolean;
}

export interface DimensionLockState {
  width: boolean;
  depth: boolean;
  height: boolean;
}

export type DeskMaterialPresetId =
  | 'wooden_desk'
  | 'green_desk'
  | 'grey_desk'
  | 'natural_wood'
  | 'green_panel'
  | 'grey_panel'
  | 'custom';

export interface DeskMaterialConfig {
  preset: DeskMaterialPresetId;
  tabletopColor: string;
  sidePanelColor: string;
  modestyPanelColor: string;
  linkPanelColors?: boolean;
}

export interface IntegratedBenchParams {
  benchHeightMm: number;
  benchDepthMm: number;
  woodThicknessMm: number;
}

export interface BowlFeederParams {
  bowlDiameterMm: number;
  bowlHeightMm: number;
  standHeightMm: number;
  armLengthMm: number;
  standOffsetMm: number;
  cameraPositionMm: Vector3Mm;
  cameraRotationDeg: Rotation3Deg;
  cameraPreset: 'top_down' | 'oblique' | 'custom';
  cameraVisible: boolean;
  trayVisible: boolean;
}

export interface DoubleDoorModuleConfig {
  leftDoorWidthMm: number;
  rightDoorWidthMm: number;
}

export interface DoubleDoorCabinetParams {
  modules: DoubleDoorModuleConfig[];
}

export interface Point2DMm {
  x: number;
  z: number;
}

export interface RoomCutout {
  id: string;
  name: string;
  corner: 'front-left' | 'front-right' | 'back-left' | 'back-right';
  sizeXMm: number;
  sizeZMm: number;
  verificationStatus: VerificationStatus;
  notes?: string;
}

export interface RoomTileGridConfig {
  tileSizeMm: number;
  subGridMm?: number;
  tilesCountX?: number;
  tilesCountZ?: number;
  borderXMm?: number;
  borderZMm?: number;
}

export interface RoomDimensionVerification {
  widthX: VerificationStatus;
  depthZ: VerificationStatus;
  heightY: VerificationStatus;
  cutouts: VerificationStatus;
}

export interface RoomDoorMetadata {
  id: string;
  name: string;
  wall: 'left' | 'right' | 'front' | 'back';
  positionAlongWallMm: number;
  widthMm: number;
  heightMm?: number;
  style?: 'temp_marker' | 'double_wood_glass';
  color?: string;
  verificationStatus: VerificationStatus;
  notes?: string;
}

export interface RoomWallFixture {
  id: string;
  name: string;
  type: 'whiteboard';
  wall: 'left' | 'right' | 'front' | 'back';
  positionAlongWallMm: number;
  widthMm: number;
  heightMm: number;
  bottomElevationMm: number;
  fixed: boolean;
  verificationStatus: VerificationStatus;
  notes?: string;
}

export interface RoomWindowMetadata {
  id: string;
  name: string;
  wall: 'left' | 'right' | 'front' | 'back';
  startAlongWallMm: number;
  widthMm: number;
  sillHeightMm: number;
  heightMm: number;
  verificationStatus: VerificationStatus;
  notes?: string;
}

export interface RoomConfig {
  id: string;
  name: string;
  shapeType?: 'rectangle' | 'polygon';
  dimensionsMm: {
    widthX: number;
    depthZ: number;
    heightY: number;
  };
  footprintPolygonMm?: Point2DMm[];
  cutouts?: RoomCutout[];
  doors?: RoomDoorMetadata[];
  wallFixtures?: RoomWallFixture[];
  windows?: RoomWindowMetadata[];
  tileGridMm?: RoomTileGridConfig;
  dimensionVerification?: RoomDimensionVerification;
  entranceSide?: 'front' | 'back' | 'left' | 'right';
  wallThicknessMm: number;
  gridSpacingMm: number;
  verificationStatus: VerificationStatus;
  notes: string;
  updatedAt: string;
}

export interface MountingSurface {
  id: string;
  name?: string;
  elevationMm: number;
  boundsMm?: {
    width: number;
    depth: number;
    offsetXMm?: number;
    offsetZMm?: number;
  };
}

export interface ObjectTemplate {
  templateId: string;
  name: string;
  category: ObjectCategory;
  geometryType: GeometryType;
  modelPath?: string;
  sourceUrl?: string;
  license?: string;
  supportsSurfacePlacement?: boolean;
  defaultDimensionsMm: Dimensions3DMm;
  defaultColor: string;
  defaultDimensionLock?: DimensionLockState;
  defaultMaterials?: DeskMaterialConfig;
  defaultBladeColor?: string;
  defaultBodyColor?: string;
  defaultDrawerCount?: number;
  defaultIntegratedBenchParams?: IntegratedBenchParams;
  defaultBowlFeederParams?: BowlFeederParams;
  defaultDoubleDoorCabinetParams?: DoubleDoorCabinetParams;
  mountingSurface?: MountingSurface;
  description: string;
}

export interface ObjectLibraryFile {
  version: string;
  updatedAt: string;
  templates: ObjectTemplate[];
}

export interface InventoryItem {
  itemId: string;
  name: string;
  category: ObjectCategory;
  templateId?: string;
  dimensionsMm?: Dimensions3DMm;
  verificationStatus: VerificationStatus;
  quantity: number;
  notes: string;
}

export interface InventoryFile {
  version: string;
  updatedAt: string;
  items: InventoryItem[];
}

export interface LabObject {
  id: string;
  name: string;
  type: GeometryType;
  templateId: string;
  modelPath?: string;
  category: ObjectCategory;
  dimensionsMm: Dimensions3DMm;
  positionMm: Vector3Mm;
  rotationDeg: Rotation3Deg;
  verificationStatus: VerificationStatus;
  positionVerificationStatus?: PositionVerificationStatus;
  color: string;
  mountingSurface?: MountingSurface;
  parentObjectId?: string | null;
  zoneId: string | null;
  locked: boolean;
  axisLock?: AxisLockState;
  dimensionLock?: DimensionLockState;
  materials?: DeskMaterialConfig;
  bladeColor?: string;
  bodyColor?: string;
  drawerCount?: number;
  integratedBenchParams?: IntegratedBenchParams;
  bowlFeederParams?: BowlFeederParams;
  doubleDoorCabinetParams?: DoubleDoorCabinetParams;
  groupId?: string | null;
  supportsSurfacePlacement?: boolean;
  liveActive?: boolean;
  visible: boolean;
  notes: string;
  updatedAt: string;
}

export type ZoneType =
  | 'work'
  | 'research'
  | 'practice'
  | 'machining'
  | 'storage'
  | 'safety'
  | 'custom';

export type ZoneShapeType = 'rectangle' | 'polygon';
export type ZoneBoundaryStyle = 'solid' | 'dashed';
export type ZoneAnnotationStyle = 'floating' | 'floor' | 'callout';
export type ZoneViewMode = 'clean' | 'overview' | 'detail' | 'selected';
export type EditorMode = 'object' | 'zone';
export type ZoneCreationTool = 'none' | 'rectangle' | 'polygon';

export interface ZoneVisibilitySettings {
  viewMode: ZoneViewMode;
  showFill: boolean;
  showBoundary: boolean;
  showName: boolean;
  showDescription: boolean;
  showLegend: boolean;
}

export interface WorkspaceZone {
  id: string;
  name: string;
  type?: ZoneType;
  description?: string;
  shapeType?: ZoneShapeType;
  color: string;
  opacity: number;
  boundaryColor?: string;
  boundaryWidth?: number;
  boundaryStyle?: ZoneBoundaryStyle;
  positionMm: {
    x: number;
    z: number;
  };
  rotationDeg?: number;
  dimensionsMm: {
    width: number;
    depth: number;
  };
  verticesMm?: Point2DMm[];
  visible: boolean;
  locked: boolean;
  showFill?: boolean;
  showBoundary?: boolean;
  showLabel?: boolean;
  showDescription?: boolean;
  annotationStyle?: ZoneAnnotationStyle;
  annotationPositionMm?: {
    x: number;
    z: number;
  };
  annotationHeightMm?: number;
  calloutAnchorMm?: {
    x: number;
    z: number;
  };
  pinAnnotation?: boolean;
  notes: string;
}

export interface LayoutData {
  layoutId: string;
  name: string;
  description: string;
  updatedAt: string;
  zones: WorkspaceZone[];
  objects: LabObject[];
  humanInstances?: HumanInstance[];
  dimensions?: PersistentDimension[];
}

export interface LayoutSummary {
  layoutId: string;
  name: string;
  description: string;
  updatedAt: string;
  objectCount: number;
  zoneCount: number;
}

export interface ViewerExportConfig {
  projectTitle: string;
  layoutVersion: string;
  exportDate: string;
  defaultCameraView: CameraMode;
  defaultZoneVisibility: ZoneViewMode;
  defaultAnnotationVisibility: boolean;
  enableMeasurement: boolean;
  includeObjectInfo: boolean;
  includeZoneDescription: boolean;
}

export interface ViewerBundlePayload {
  room: RoomConfig;
  layout: LayoutData;
  members?: MemberProfile[];
  config: ViewerExportConfig;
  embeddedAssets?: Record<string, string>;
}

export type CameraMode = 'perspective' | 'top' | 'entrance';
export type TransformMode = 'select' | 'translate' | 'rotate';
export type DimensionMode = 'linear' | 'aligned' | 'object' | 'clearance' | 'wall';
export type SnapPointKind = 'corner' | 'edge' | 'midpoint' | 'center' | 'wall';

export interface DimensionAnchor {
  kind: 'point' | 'object' | 'wall';
  objectId?: string;
  snapKind?: SnapPointKind;
  /** Local offset relative to object center (mm) when kind === 'object', or world point when 'point'/'wall' */
  pointMm: Vector3Mm;
}

export interface PersistentDimension {
  id: string;
  mode: DimensionMode;
  anchorA: DimensionAnchor;
  anchorB: DimensionAnchor;
  persistent: boolean;
  label?: string;
  createdAt: string;
}

export type SelectionTarget =
  | { kind: 'room' }
  | { kind: 'object'; id: string }
  | { kind: 'zone'; id: string }
  | { kind: 'human'; id: string }
  | { kind: 'member'; id: string }
  | null;

export type HumanBehaviorId =
  | 'standing'
  | 'walking'
  | 'sitting'
  | 'computer_working'
  | 'machine_operating'
  | 'presenting'
  | 'observing'
  | 'discussing'
  | 'inspecting';

export type InteractionAnchorType =
  | 'seat'
  | 'operator'
  | 'keyboard'
  | 'control_panel'
  | 'presentation'
  | 'observation'
  | 'waypoint';

export interface InteractionAnchor {
  anchorId: string;
  type: InteractionAnchorType;
  label: string;
  localPositionMm: Vector3Mm;
  localRotationDegY: number;
}

export interface MemberProfile {
  memberId: string;
  fullName: string;
  role: string;
  researchTeam: string;
  profileAvatar?: string;
  faceTexture?: string;
  characterAsset: string;
  height: number; // mm
  weight: number; // kg
  bodyWidth: number; // mm
  bodyDepth: number; // mm
  shirtColor: string;
  trousersColor: string;
  shoeColor: string;
}

export interface MemberLibraryFile {
  version: string;
  updatedAt: string;
  members: MemberProfile[];
}

export interface HumanInstance {
  instanceId: string;
  memberId: string;
  position: Vector3Mm;
  rotation: Rotation3Deg;
  behaviorId: HumanBehaviorId;
  targetObjectId: string | null;
  interactionAnchorId: string | null;
  manualOffsetMm?: Vector3Mm;
  waypointsMm?: Point2DMm[];
  animationEnabled: boolean;
  animationSpeed: number;
  dimensionsLocked: boolean;
  positionLocked: boolean;
  visible: boolean;
}

export interface BehaviorDefinition {
  behaviorId: HumanBehaviorId;
  displayName: string;
  animationClip: string;
  loop: boolean;
  playbackSpeed: number;
  requiredTargetType?: string[];
  requiredAnchorType?: InteractionAnchorType;
  fallbackBehavior: HumanBehaviorId;
  transitionDuration: number;
}
