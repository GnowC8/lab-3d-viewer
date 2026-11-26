export type VerificationStatus = 'measured' | 'estimated' | 'unknown';

export type GeometryType =
  | 'workbench'
  | 'table'
  | 'cabinet'
  | 'rack'
  | 'equipment'
  | 'chair'
  | 'box';

export type ObjectCategory =
  | 'workstation'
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

export interface RoomConfig {
  id: string;
  name: string;
  dimensionsMm: {
    widthX: number;
    depthZ: number;
    heightY: number;
  };
  wallThicknessMm: number;
  gridSpacingMm: number;
  verificationStatus: VerificationStatus;
  notes: string;
  updatedAt: string;
}

export interface ObjectTemplate {
  templateId: string;
  name: string;
  category: ObjectCategory;
  geometryType: GeometryType;
  defaultDimensionsMm: Dimensions3DMm;
  defaultColor: string;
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
  category: ObjectCategory;
  dimensionsMm: Dimensions3DMm;
  positionMm: Vector3Mm;
  rotationDeg: Rotation3Deg;
  verificationStatus: VerificationStatus;
  color: string;
  zoneId: string | null;
  locked: boolean;
  visible: boolean;
  notes: string;
  updatedAt: string;
}

export interface WorkspaceZone {
  id: string;
  name: string;
  color: string;
  opacity: number;
  positionMm: {
    x: number;
    z: number;
  };
  dimensionsMm: {
    width: number;
    depth: number;
  };
  visible: boolean;
  locked: boolean;
  notes: string;
}

export interface LayoutData {
  layoutId: string;
  name: string;
  description: string;
  updatedAt: string;
  zones: WorkspaceZone[];
  objects: LabObject[];
}

export interface LayoutSummary {
  layoutId: string;
  name: string;
  description: string;
  updatedAt: string;
  objectCount: number;
  zoneCount: number;
}

export type CameraMode = 'perspective' | 'top';
export type TransformMode = 'select' | 'translate' | 'rotate';

export type SelectionTarget =
  | { kind: 'room' }
  | { kind: 'object'; id: string }
  | { kind: 'zone'; id: string }
  | null;
