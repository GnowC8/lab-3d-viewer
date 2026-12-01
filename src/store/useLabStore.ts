import { create } from 'zustand';
import type {
  CameraMode,
  DimensionAnchor,
  DimensionMode,
  EditorMode,
  HumanBehaviorId,
  HumanInstance,
  InventoryFile,
  LabObject,
  LayoutData,
  LayoutSummary,
  MemberProfile,
  ObjectLibraryFile,
  ObjectTemplate,
  PersistentDimension,
  Point2DMm,
  RoomConfig,
  Rotation3Deg,
  SelectionTarget,
  TransformMode,
  Vector3Mm,
  ViewerBundlePayload,
  ViewerExportConfig,
  WorkspaceZone,
  ZoneCreationTool,
  ZoneViewMode,
  ZoneVisibilitySettings,
} from '../types/lab';
import { computePolygonBBoxMm } from '../utils/zoneGeometry';
import type { AlignmentGuide } from '../utils/geometryMath';
import {
  fetchInventory,
  fetchLayout,
  fetchLayoutsList,
  fetchLibrary,
  fetchMembers,
  fetchRoom,
  saveLayout,
  saveMembers,
  saveRoom,
} from '../services/api';
import {
  getObjectInteractionAnchors,
  getSuggestedBehaviorForAnchor,
  resolveHumanWorldTransform,
} from '../human/interactionAnchors';
import { generateId } from '../utils/units';

interface HistorySnapshot {
  room: RoomConfig;
  layout: LayoutData;
}

type SyncStatus = 'connecting' | 'synced' | 'saving' | 'error';

export type InspectorView = 'isometric' | 'front' | 'rear' | 'left' | 'right' | 'top';

export interface ViewportContextMenu {
  objectId: string;
  x: number;
  y: number;
}

interface LabStoreState {
  loading: boolean;
  error: string | null;

  room: RoomConfig | null;
  library: ObjectLibraryFile | null;
  inventory: InventoryFile | null;
  members: MemberProfile[];
  layoutsList: LayoutSummary[];
  layout: LayoutData | null;

  selection: SelectionTarget;
  cameraMode: CameraMode;
  cameraResetTick: number;
  transformMode: TransformMode;
  snapEnabled: boolean;
  snapStepMm: number;

  inspectedObjectId: string | null;
  inspectorView: InspectorView;
  inspectorViewTick: number;
  contextMenu: ViewportContextMenu | null;

  showGrid: boolean;
  showAxes: boolean;
  showWalls: boolean;
  showZones: boolean;
  showStatusColors: boolean;
  showLabels: boolean;
  showPropertiesPanel: boolean;
  showSafetyCheck: boolean;
  liveMode: boolean;
  isDraggingTransform: boolean;

  editorMode: EditorMode;
  zoneCreationTool: ZoneCreationTool;
  zoneVisibility: ZoneVisibilitySettings;
  cameraFocusTarget: {
    xMm: number;
    yMm: number;
    zMm: number;
    spanMm: number;
    tick: number;
  } | null;

  smartDistanceEnabled: boolean;
  smartAlignmentEnabled: boolean;
  objectSnapEnabled: boolean;
  showDimensions: boolean;
  dimToolActive: boolean;
  dimToolMode: DimensionMode;
  dimPendingAnchor: DimensionAnchor | null;
  liveDragPreview: {
    id: string;
    positionMm: Vector3Mm;
    rotationDeg: Rotation3Deg;
    guides: AlignmentGuide[];
  } | null;

  syncStatus: SyncStatus;
  lastSyncMessage: string;
  lastSavedAt: string | null;

  viewerMode: boolean;
  viewerConfig: ViewerExportConfig | null;
  embeddedAssets: Record<string, string>;

  past: HistorySnapshot[];
  future: HistorySnapshot[];

  // Lifecycle & live sync
  initialize: () => Promise<void>;
  initViewerData: (payload: ViewerBundlePayload) => void;
  setSyncStatus: (status: SyncStatus, message?: string) => void;
  reloadFromDisk: (scope: 'room' | 'library' | 'inventory' | 'layout' | 'all', layoutId?: string) => Promise<void>;
  switchLayout: (layoutId: string) => Promise<void>;
  createNewLayout: (name: string, copyCurrent: boolean) => Promise<void>;
  saveNow: () => Promise<void>;

  // Selection & Viewport
  setSelection: (selection: SelectionTarget) => void;
  setCameraMode: (mode: CameraMode) => void;
  triggerCameraReset: () => void;
  setTransformMode: (mode: TransformMode) => void;
  setSnapEnabled: (enabled: boolean) => void;
  setSnapStepMm: (step: number) => void;
  setInspectedObjectId: (id: string | null) => void;
  setInspectorView: (view: InspectorView) => void;
  setContextMenu: (menu: ViewportContextMenu | null) => void;
  toggleViewOption: (
    key:
      | 'showGrid'
      | 'showAxes'
      | 'showWalls'
      | 'showZones'
      | 'showStatusColors'
      | 'showLabels'
      | 'smartDistanceEnabled'
      | 'smartAlignmentEnabled'
      | 'objectSnapEnabled'
      | 'showDimensions'
      | 'showPropertiesPanel'
      | 'showSafetyCheck'
      | 'liveMode'
  ) => void;
  setIsDraggingTransform: (dragging: boolean) => void;
  setDimToolActive: (active: boolean) => void;
  setDimToolMode: (mode: DimensionMode) => void;
  setDimPendingAnchor: (anchor: DimensionAnchor | null) => void;
  setLiveDragPreview: (
    preview: {
      id: string;
      positionMm: Vector3Mm;
      rotationDeg: Rotation3Deg;
      guides: AlignmentGuide[];
    } | null
  ) => void;
  addDimension: (dim: Omit<PersistentDimension, 'id' | 'createdAt'>) => void;
  deleteDimension: (id: string) => void;
  clearDimensions: (onlyTemporary?: boolean) => void;

  // Room mutations
  updateRoom: (patch: Partial<RoomConfig>, pushHistory?: boolean) => void;
  updateRoomDimensions: (patch: Partial<RoomConfig['dimensionsMm']>) => void;

  // Object mutations
  addObjectFromTemplate: (template: ObjectTemplate, positionMm?: { x: number; z: number }) => void;
  updateObject: (id: string, patch: Partial<LabObject>, options?: { pushHistory?: boolean; persist?: boolean }) => void;
  duplicateObject: (id: string) => void;
  deleteObject: (id: string) => void;
  rotateObjectBy: (id: string, deltaDegY: number) => void;

  // Zone mutations & view modes
  setEditorMode: (mode: EditorMode) => void;
  setZoneCreationTool: (tool: ZoneCreationTool) => void;
  setZoneViewMode: (mode: ZoneViewMode) => void;
  toggleZoneVisibilityFlag: (
    key: 'showFill' | 'showBoundary' | 'showName' | 'showDescription' | 'showLegend'
  ) => void;
  focusCameraOnZone: (id: string) => void;
  addZone: () => void;
  addRectangleZone: (bounds: { centerXMm: number; centerZMm: number; widthMm: number; depthMm: number }) => void;
  addPolygonZone: (worldPointsMm: Point2DMm[]) => void;
  duplicateZone: (id: string) => void;
  updateZone: (id: string, patch: Partial<WorkspaceZone>, pushHistory?: boolean) => void;
  deleteZone: (id: string) => void;

  // Member Library & Human Instance mutations
  addMember: (partial?: Partial<MemberProfile>) => MemberProfile;
  updateMember: (memberId: string, patch: Partial<MemberProfile>) => void;
  duplicateMember: (memberId: string) => void;
  deleteMember: (memberId: string) => { ok: boolean; error?: string };
  addHumanFromMember: (memberId: string, options?: { behaviorId?: HumanBehaviorId; targetObjectId?: string | null }) => void;
  updateHumanInstance: (instanceId: string, patch: Partial<HumanInstance>, pushHistory?: boolean) => void;
  duplicateHumanInstance: (instanceId: string) => void;
  deleteHumanInstance: (instanceId: string) => void;
  assignHumanTarget: (instanceId: string, targetObjectId: string | null, anchorId?: string | null) => void;

  // History
  pushHistorySnapshot: () => void;
  undo: () => void;
  redo: () => void;

  // Import / Export
  exportBundleJson: () => string;
  importBundleJson: (rawJson: string) => Promise<void>;
}

const MAX_HISTORY = 50;
let roomSaveTimer: ReturnType<typeof setTimeout> | null = null;
let layoutSaveTimer: ReturnType<typeof setTimeout> | null = null;
let membersSaveTimer: ReturnType<typeof setTimeout> | null = null;

function cloneSnapshot(room: RoomConfig, layout: LayoutData): HistorySnapshot {
  return {
    room: structuredClone(room),
    layout: structuredClone(layout),
  };
}

export const useLabStore = create<LabStoreState>((set, get) => {
  const scheduleRoomSave = () => {
    if (get().viewerMode) return;
    if (roomSaveTimer) clearTimeout(roomSaveTimer);
    set({ syncStatus: 'saving', lastSyncMessage: 'Saving room.json...' });
    roomSaveTimer = setTimeout(async () => {
      const { room } = get();
      if (!room) return;
      try {
        const saved = await saveRoom(room);
        set({
          room: saved,
          syncStatus: 'synced',
          lastSyncMessage: 'Saved room.json',
          lastSavedAt: saved.updatedAt,
        });
      } catch (err) {
        set({ syncStatus: 'error', lastSyncMessage: `Room save failed: ${String(err)}` });
      }
    }, 300);
  };

  const scheduleLayoutSave = () => {
    if (get().viewerMode) return;
    if (layoutSaveTimer) clearTimeout(layoutSaveTimer);
    set({ syncStatus: 'saving', lastSyncMessage: 'Saving layout...' });
    layoutSaveTimer = setTimeout(async () => {
      const { layout } = get();
      if (!layout) return;
      try {
        const saved = await saveLayout(layout);
        const layoutsList = await fetchLayoutsList();
        set({
          layout: saved,
          layoutsList,
          syncStatus: 'synced',
          lastSyncMessage: `Saved ${saved.layoutId}.json`,
          lastSavedAt: saved.updatedAt,
        });
      } catch (err) {
        set({ syncStatus: 'error', lastSyncMessage: `Layout save failed: ${String(err)}` });
      }
    }, 300);
  };

  const scheduleMembersSave = () => {
    if (get().viewerMode) return;
    if (membersSaveTimer) clearTimeout(membersSaveTimer);
    membersSaveTimer = setTimeout(async () => {
      try {
        await saveMembers({
          version: '1.0.0',
          updatedAt: new Date().toISOString(),
          members: get().members,
        });
      } catch (err) {
        set({ syncStatus: 'error', lastSyncMessage: `Members save failed: ${String(err)}` });
      }
    }, 300);
  };

  return {
    loading: true,
    error: null,

    room: null,
    library: null,
    inventory: null,
    members: [],
    layoutsList: [],
    layout: null,

    selection: { kind: 'room' },
    cameraMode: 'perspective',
    cameraResetTick: 0,
    transformMode: 'translate',
    snapEnabled: true,
    snapStepMm: 100,

    inspectedObjectId: null,
    inspectorView: 'isometric',
    inspectorViewTick: 0,
    contextMenu: null,

    showGrid: true,
    showAxes: true,
    showWalls: true,
    showZones: true,
    showStatusColors: false,
    showLabels: false,
    showPropertiesPanel: false,
    showSafetyCheck: false,
    liveMode: false,
    isDraggingTransform: false,

    editorMode: 'object',
    zoneCreationTool: 'none',
    zoneVisibility: {
      viewMode: 'overview',
      showFill: true,
      showBoundary: true,
      showName: true,
      showDescription: false,
      showLegend: false,
    },
    cameraFocusTarget: null,

    smartDistanceEnabled: true,
    smartAlignmentEnabled: true,
    objectSnapEnabled: true,
    showDimensions: true,
    dimToolActive: false,
    dimToolMode: 'linear',
    dimPendingAnchor: null,
    liveDragPreview: null,

    syncStatus: 'connecting',
    lastSyncMessage: 'Loading project data...',
    lastSavedAt: null,

    viewerMode: false,
    viewerConfig: null,
    embeddedAssets: {},

    past: [],
    future: [],

    initViewerData: (payload) => {
      const { room, layout, members, config, embeddedAssets } = payload;
      set({
        loading: false,
        error: null,
        viewerMode: true,
        viewerConfig: config,
        embeddedAssets: embeddedAssets ?? {},
        room,
        members: Array.isArray(members) ? members : [],
        layout: {
          ...layout,
          zones: Array.isArray(layout.zones) ? layout.zones : [],
          humanInstances: Array.isArray(layout.humanInstances) ? layout.humanInstances : [],
          dimensions: Array.isArray(layout.dimensions) ? layout.dimensions : [],
        },
        selection: { kind: 'room' },
        cameraMode: config.defaultCameraView,
        showLabels: Boolean(config.defaultAnnotationVisibility),
        showAxes: false,
        editorMode: 'object',
        zoneCreationTool: 'none',
        dimToolActive: false,
        syncStatus: 'synced',
        lastSyncMessage: 'Read-only Viewer Mode',
      });
      get().setZoneViewMode(config.defaultZoneVisibility);
    },

    initialize: async () => {
      set({ loading: true, error: null });
      try {
        const [room, library, inventory, membersFile, layoutsList] = await Promise.all([
          fetchRoom(),
          fetchLibrary(),
          fetchInventory(),
          fetchMembers().catch(() => ({ version: '1.0.0', updatedAt: '', members: [] })),
          fetchLayoutsList(),
        ]);

        const preferredId =
          layoutsList.find((l) => l.layoutId === 'current_layout')?.layoutId ||
          layoutsList[0]?.layoutId ||
          'current_layout';

        const layout = await fetchLayout(preferredId);
        set({
          room,
          library,
          inventory,
          members: Array.isArray(membersFile?.members) ? membersFile.members : [],
          layoutsList,
          layout,
          loading: false,
          syncStatus: 'synced',
          lastSyncMessage: `Loaded ${layout.layoutId}.json`,
          lastSavedAt: layout.updatedAt,
        });
      } catch (err) {
        set({
          loading: false,
          error: `Failed to connect to local data API: ${String(err)}`,
          syncStatus: 'error',
          lastSyncMessage: 'API connection error',
        });
      }
    },

    setSyncStatus: (status, message) => {
      set((state) => ({
        syncStatus: status,
        lastSyncMessage: message ?? state.lastSyncMessage,
      }));
    },

    reloadFromDisk: async (scope, layoutId) => {
      try {
        const currentLayoutId = get().layout?.layoutId || 'current_layout';
        if (scope === 'room' || scope === 'all') {
          const room = await fetchRoom();
          set({ room, syncStatus: 'synced', lastSyncMessage: 'Live updated room.json from disk' });
        }
        if (scope === 'library' || scope === 'all') {
          const library = await fetchLibrary();
          set({ library, syncStatus: 'synced', lastSyncMessage: 'Live updated object_library.json' });
        }
        if (scope === 'inventory' || scope === 'all') {
          const inventory = await fetchInventory();
          set({ inventory, syncStatus: 'synced', lastSyncMessage: 'Live updated inventory.json' });
        }
        if (scope === 'layout' || scope === 'all') {
          const layoutsList = await fetchLayoutsList();
          set({ layoutsList });
          if (!layoutId || layoutId === currentLayoutId) {
            const layout = await fetchLayout(currentLayoutId);
            set((state) => {
              // Keep selection valid if object/zone still exists
              let selection = state.selection;
              if (selection && selection.kind === 'object') {
                const selectedId = selection.id;
                if (!layout.objects.some((o) => o.id === selectedId)) {
                  selection = { kind: 'room' };
                }
              } else if (selection && selection.kind === 'zone') {
                const selectedId = selection.id;
                if (!layout.zones.some((z) => z.id === selectedId)) {
                  selection = { kind: 'room' };
                }
              }
              return {
                layout,
                selection,
                syncStatus: 'synced',
                lastSyncMessage: `Live updated ${currentLayoutId}.json from disk`,
                lastSavedAt: layout.updatedAt,
              };
            });
          }
        }
      } catch (err) {
        set({ syncStatus: 'error', lastSyncMessage: `Live reload failed: ${String(err)}` });
      }
    },

    switchLayout: async (layoutId) => {
      try {
        set({ syncStatus: 'saving', lastSyncMessage: `Opening ${layoutId}...` });
        const layout = await fetchLayout(layoutId);
        set({
          layout,
          selection: { kind: 'room' },
          past: [],
          future: [],
          syncStatus: 'synced',
          lastSyncMessage: `Opened ${layout.name}`,
          lastSavedAt: layout.updatedAt,
        });
      } catch (err) {
        set({ syncStatus: 'error', lastSyncMessage: `Failed to open layout: ${String(err)}` });
      }
    },

    createNewLayout: async (name, copyCurrent) => {
      const current = get().layout;
      const slug = name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '') || `layout_${Date.now().toString(36)}`;

      const newLayout: LayoutData = {
        layoutId: slug,
        name: name.trim() || slug,
        description: copyCurrent && current ? `Copied from ${current.name}` : 'New empty layout',
        updatedAt: new Date().toISOString(),
        zones: copyCurrent && current ? structuredClone(current.zones) : [],
        objects: copyCurrent && current ? structuredClone(current.objects) : [],
      };

      set({ syncStatus: 'saving', lastSyncMessage: `Creating ${slug}.json...` });
      try {
        const saved = await saveLayout(newLayout);
        const layoutsList = await fetchLayoutsList();
        set({
          layout: saved,
          layoutsList,
          selection: { kind: 'room' },
          past: [],
          future: [],
          syncStatus: 'synced',
          lastSyncMessage: `Created ${saved.layoutId}.json`,
          lastSavedAt: saved.updatedAt,
        });
      } catch (err) {
        set({ syncStatus: 'error', lastSyncMessage: `Create layout failed: ${String(err)}` });
      }
    },

    saveNow: async () => {
      if (roomSaveTimer) clearTimeout(roomSaveTimer);
      if (layoutSaveTimer) clearTimeout(layoutSaveTimer);
      const { room, layout } = get();
      if (!room || !layout) return;
      set({ syncStatus: 'saving', lastSyncMessage: 'Saving project data...' });
      try {
        const [savedRoom, savedLayout] = await Promise.all([saveRoom(room), saveLayout(layout)]);
        const layoutsList = await fetchLayoutsList();
        set({
          room: savedRoom,
          layout: savedLayout,
          layoutsList,
          syncStatus: 'synced',
          lastSyncMessage: `Saved ${savedLayout.layoutId}.json & room.json`,
          lastSavedAt: savedLayout.updatedAt,
        });
      } catch (err) {
        set({ syncStatus: 'error', lastSyncMessage: `Save failed: ${String(err)}` });
      }
    },

    setSelection: (selection) =>
      set((state) => ({
        selection,
        showPropertiesPanel:
          selection && selection.kind !== 'room' ? true : state.showPropertiesPanel,
      })),
    setCameraMode: (cameraMode) => set({ cameraMode }),
    triggerCameraReset: () => set((s) => ({ cameraResetTick: s.cameraResetTick + 1 })),
    setTransformMode: (transformMode) => set({ transformMode }),
    setSnapEnabled: (snapEnabled) => set({ snapEnabled }),
    setSnapStepMm: (snapStepMm) => set({ snapStepMm }),
    setInspectedObjectId: (inspectedObjectId) =>
      set((s) => ({
        inspectedObjectId,
        contextMenu: null,
        ...(inspectedObjectId
          ? {
              inspectorView: 'isometric' as InspectorView,
              inspectorViewTick: s.inspectorViewTick + 1,
              selection: { kind: 'object' as const, id: inspectedObjectId },
            }
          : {}),
      })),
    setInspectorView: (inspectorView) =>
      set((s) => ({ inspectorView, inspectorViewTick: s.inspectorViewTick + 1 })),
    setContextMenu: (contextMenu) => set({ contextMenu }),
    toggleViewOption: (key) => set((s) => ({ [key]: !s[key] })),
    setIsDraggingTransform: (isDraggingTransform) => set({ isDraggingTransform }),
    setDimToolActive: (dimToolActive) =>
      set({ dimToolActive, dimPendingAnchor: null }),
    setDimToolMode: (dimToolMode) =>
      set({ dimToolMode, dimPendingAnchor: null }),
    setDimPendingAnchor: (dimPendingAnchor) => set({ dimPendingAnchor }),
    setLiveDragPreview: (liveDragPreview) => set({ liveDragPreview }),

    addDimension: (dim) => {
      const { layout } = get();
      if (!layout) return;
      if (dim.persistent) get().pushHistorySnapshot();
      const nextDim: PersistentDimension = {
        ...dim,
        id: generateId('dim'),
        createdAt: new Date().toISOString(),
      };
      set({
        layout: {
          ...layout,
          dimensions: [...(layout.dimensions || []), nextDim],
          updatedAt: new Date().toISOString(),
        },
      });
      if (dim.persistent) scheduleLayoutSave();
    },

    deleteDimension: (id) => {
      const { layout } = get();
      if (!layout) return;
      get().pushHistorySnapshot();
      set({
        layout: {
          ...layout,
          dimensions: (layout.dimensions || []).filter((d) => d.id !== id),
          updatedAt: new Date().toISOString(),
        },
      });
      scheduleLayoutSave();
    },

    clearDimensions: (onlyTemporary = false) => {
      const { layout } = get();
      if (!layout) return;
      if (!onlyTemporary) get().pushHistorySnapshot();
      set({
        layout: {
          ...layout,
          dimensions: onlyTemporary
            ? (layout.dimensions || []).filter((d) => d.persistent)
            : [],
          updatedAt: new Date().toISOString(),
        },
      });
      if (!onlyTemporary) scheduleLayoutSave();
    },

    pushHistorySnapshot: () => {
      const { room, layout, past } = get();
      if (!room || !layout) return;
      const snap = cloneSnapshot(room, layout);
      const nextPast = [...past.slice(-(MAX_HISTORY - 1)), snap];
      set({ past: nextPast, future: [] });
    },

    updateRoom: (patch, pushHistory = true) => {
      const { room, layout } = get();
      if (!room || !layout) return;
      if (pushHistory) get().pushHistorySnapshot();
      const updated: RoomConfig = {
        ...room,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      set({ room: updated });
      scheduleRoomSave();
    },

    updateRoomDimensions: (patch) => {
      const { room } = get();
      if (!room) return;
      get().updateRoom(
        {
          dimensionsMm: {
            widthX: Math.max(1000, patch.widthX ?? room.dimensionsMm.widthX),
            depthZ: Math.max(1000, patch.depthZ ?? room.dimensionsMm.depthZ),
            heightY: Math.max(1500, patch.heightY ?? room.dimensionsMm.heightY),
          },
        },
        true
      );
    },

    addObjectFromTemplate: (template, overridePos) => {
      const { room, layout } = get();
      if (!room || !layout) return;
      get().pushHistorySnapshot();

      const countSame = layout.objects.filter((o) => o.templateId === template.templateId).length;
      const offset = (countSame % 6) * 200;
      const cx =
        overridePos?.x ??
        Math.min(
          Math.max(
            template.defaultDimensionsMm.width / 2 + 200,
            Math.round(room.dimensionsMm.widthX / 2) + offset
          ),
          room.dimensionsMm.widthX - template.defaultDimensionsMm.width / 2
        );
      const cz =
        overridePos?.z ??
        Math.min(
          Math.max(
            template.defaultDimensionsMm.depth / 2 + 200,
            Math.round(room.dimensionsMm.depthZ / 2) + offset
          ),
          room.dimensionsMm.depthZ - template.defaultDimensionsMm.depth / 2
        );

      const newObj: LabObject = {
        id: generateId('obj'),
        name: `${template.name} #${countSame + 1}`,
        type: template.geometryType,
        templateId: template.templateId,
        modelPath: template.modelPath,
        category: template.category,
        dimensionsMm: { ...template.defaultDimensionsMm },
        positionMm: { x: Math.round(cx), y: 0, z: Math.round(cz) },
        rotationDeg: { x: 0, y: 0, z: 0 },
        verificationStatus: 'estimated',
        color: template.defaultColor,
        mountingSurface: template.mountingSurface
          ? {
              ...template.mountingSurface,
              boundsMm: template.mountingSurface.boundsMm
                ? { ...template.mountingSurface.boundsMm }
                : undefined,
            }
          : undefined,
        zoneId: null,
        locked: false,
        dimensionLock: template.defaultDimensionLock ? { ...template.defaultDimensionLock } : undefined,
        materials: template.defaultMaterials ? { ...template.defaultMaterials } : undefined,
        bladeColor: template.defaultBladeColor,
        bodyColor: template.defaultBodyColor,
        drawerCount: template.defaultDrawerCount,
        integratedBenchParams: template.defaultIntegratedBenchParams
          ? { ...template.defaultIntegratedBenchParams }
          : undefined,
        bowlFeederParams: template.defaultBowlFeederParams
          ? structuredClone(template.defaultBowlFeederParams)
          : undefined,
        doubleDoorCabinetParams: template.defaultDoubleDoorCabinetParams
          ? structuredClone(template.defaultDoubleDoorCabinetParams)
          : undefined,
        groupId: null,
        supportsSurfacePlacement: template.supportsSurfacePlacement,
        visible: true,
        notes: '',
        updatedAt: new Date().toISOString(),
      };

      set({
        layout: {
          ...layout,
          objects: [...layout.objects, newObj],
          updatedAt: new Date().toISOString(),
        },
        selection: { kind: 'object', id: newObj.id },
      });
      scheduleLayoutSave();
    },

    updateObject: (id, patch, options = {}) => {
      const { pushHistory = true, persist = true } = options;
      const { layout } = get();
      if (!layout) return;
      const target = layout.objects.find((o) => o.id === id);
      if (!target) return;
      if (pushHistory) get().pushHistorySnapshot();

      const effectiveLock = patch.axisLock ?? target.axisLock ?? { x: false, y: false, z: false };
      const effectiveDimLock = patch.dimensionLock ?? target.dimensionLock ?? {
        width: false,
        depth: false,
        height: false,
      };
      const nextDrawerCount =
        patch.drawerCount !== undefined
          ? effectiveDimLock.height
            ? target.drawerCount
            : Math.max(1, Math.min(12, Math.round(patch.drawerCount)))
          : target.drawerCount;

      const nextPositionMm = patch.positionMm
        ? {
            x: effectiveLock.x ? target.positionMm.x : patch.positionMm.x,
            y: effectiveLock.y ? target.positionMm.y : patch.positionMm.y,
            z: effectiveLock.z ? target.positionMm.z : patch.positionMm.z,
          }
        : target.positionMm;

      const nextRotationDeg = patch.rotationDeg ?? target.rotationDeg;

      const computedHeight =
        patch.drawerCount !== undefined && !effectiveDimLock.height && nextDrawerCount !== undefined
          ? nextDrawerCount * 330
          : patch.dimensionsMm
          ? effectiveDimLock.height
            ? target.dimensionsMm.height
            : Math.max(50, patch.dimensionsMm.height)
          : target.dimensionsMm.height;

      const nextDimensionsMm =
        patch.dimensionsMm || (patch.drawerCount !== undefined && !effectiveDimLock.height)
          ? {
              width: patch.dimensionsMm
                ? effectiveDimLock.width
                  ? target.dimensionsMm.width
                  : Math.max(50, patch.dimensionsMm.width)
                : target.dimensionsMm.width,
              depth: patch.dimensionsMm
                ? effectiveDimLock.depth
                  ? target.dimensionsMm.depth
                  : Math.max(50, patch.dimensionsMm.depth)
                : target.dimensionsMm.depth,
              height: computedHeight,
            }
          : patch.doubleDoorCabinetParams && !effectiveDimLock.width
          ? {
              ...target.dimensionsMm,
              width: Math.max(
                200,
                patch.doubleDoorCabinetParams.modules.reduce(
                  (sum, m) => sum + m.leftDoorWidthMm + m.rightDoorWidthMm,
                  0
                )
              ),
            }
          : patch.bowlFeederParams
          ? {
              width: effectiveDimLock.width
                ? target.dimensionsMm.width
                : Math.max(
                    patch.bowlFeederParams.bowlDiameterMm,
                    patch.bowlFeederParams.standOffsetMm + patch.bowlFeederParams.bowlDiameterMm / 2 + 120
                  ),
              depth: effectiveDimLock.depth
                ? target.dimensionsMm.depth
                : Math.max(patch.bowlFeederParams.bowlDiameterMm, 450),
              height: effectiveDimLock.height
                ? target.dimensionsMm.height
                : Math.max(patch.bowlFeederParams.bowlHeightMm, patch.bowlFeederParams.standHeightMm + 120),
            }
          : target.dimensionsMm;

      // Compute delta for any attached children (parentObjectId === id)
      const dx = nextPositionMm.x - target.positionMm.x;
      const dy = nextPositionMm.y - target.positionMm.y;
      const dz = nextPositionMm.z - target.positionMm.z;
      const dYaw = nextRotationDeg.y - target.rotationDeg.y;
      const dHeight = nextDimensionsMm.height - target.dimensionsMm.height;
      const hasParentTransform = dx !== 0 || dy !== 0 || dz !== 0 || dYaw !== 0 || dHeight !== 0;

      const rad = (dYaw * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);

      const updatedObjects = layout.objects.map((obj) => {
        if (obj.id === id) {
          return {
            ...obj,
            ...patch,
            drawerCount: nextDrawerCount,
            positionMm: nextPositionMm,
            rotationDeg: nextRotationDeg,
            dimensionsMm: nextDimensionsMm,
            updatedAt: new Date().toISOString(),
          };
        }

        const isGroupPeer =
          Boolean(target.groupId) && obj.groupId === target.groupId && (dx !== 0 || dy !== 0 || dz !== 0 || dYaw !== 0);

        if ((hasParentTransform && obj.parentObjectId === id) || isGroupPeer) {
          const relX = obj.positionMm.x - target.positionMm.x;
          const relZ = obj.positionMm.z - target.positionMm.z;
          // Three.js Y-rotation maps (x, z) -> (x*cos + z*sin, -x*sin + z*cos)
          const rotRelX = dYaw !== 0 ? Math.round(relX * cos + relZ * sin) : relX;
          const rotRelZ = dYaw !== 0 ? Math.round(-relX * sin + relZ * cos) : relZ;

          return {
            ...obj,
            positionMm: {
              x: nextPositionMm.x + rotRelX,
              y: obj.positionMm.y + dy + (obj.parentObjectId === id ? dHeight : 0),
              z: nextPositionMm.z + rotRelZ,
            },
            rotationDeg: {
              ...obj.rotationDeg,
              y: ((obj.rotationDeg.y + dYaw) % 360 + 360) % 360,
            },
            updatedAt: new Date().toISOString(),
          };
        }

        return obj;
      });

      const updatedHumans = (layout.humanInstances ?? []).map((h) => {
        if (h.targetObjectId !== id) return h;
        const resolved = resolveHumanWorldTransform(h, updatedObjects);
        return { ...h, position: resolved.position, rotation: resolved.rotation };
      });

      set({
        layout: {
          ...layout,
          objects: updatedObjects,
          humanInstances: updatedHumans,
          updatedAt: new Date().toISOString(),
        },
      });
      if (persist) scheduleLayoutSave();
    },

    duplicateObject: (id) => {
      const { layout } = get();
      if (!layout) return;
      const source = layout.objects.find((o) => o.id === id);
      if (!source) return;
      get().pushHistorySnapshot();

      const copy: LabObject = {
        ...structuredClone(source),
        id: generateId('obj'),
        name: `${source.name} (Copy)`,
        positionMm: {
          x: source.positionMm.x + 300,
          y: source.positionMm.y,
          z: source.positionMm.z + 300,
        },
        locked: false,
        updatedAt: new Date().toISOString(),
      };

      set({
        layout: {
          ...layout,
          objects: [...layout.objects, copy],
          updatedAt: new Date().toISOString(),
        },
        selection: { kind: 'object', id: copy.id },
      });
      scheduleLayoutSave();
    },

    deleteObject: (id) => {
      const { layout, selection } = get();
      if (!layout) return;
      get().pushHistorySnapshot();
      set({
        layout: {
          ...layout,
          objects: layout.objects
            .filter((o) => o.id !== id)
            .map((o) => (o.parentObjectId === id ? { ...o, parentObjectId: null } : o)),
          humanInstances: (layout.humanInstances ?? []).map((h) =>
            h.targetObjectId === id
              ? { ...h, targetObjectId: null, interactionAnchorId: null }
              : h
          ),
          updatedAt: new Date().toISOString(),
        },
        selection: selection?.kind === 'object' && selection.id === id ? { kind: 'room' } : selection,
      });
      scheduleLayoutSave();
    },

    rotateObjectBy: (id, deltaDegY) => {
      const { layout } = get();
      if (!layout) return;
      const target = layout.objects.find((o) => o.id === id);
      if (!target || target.locked) return;
      const nextY = ((target.rotationDeg.y + deltaDegY) % 360 + 360) % 360;
      get().updateObject(id, {
        rotationDeg: { ...target.rotationDeg, y: nextY },
      });
    },

    setEditorMode: (mode) =>
      set((state) => ({
        editorMode: mode,
        zoneCreationTool: mode === 'object' ? 'none' : state.zoneCreationTool,
      })),

    setZoneCreationTool: (tool) =>
      set((state) => ({
        zoneCreationTool: tool,
        editorMode: tool !== 'none' ? 'zone' : state.editorMode,
        cameraMode: tool !== 'none' ? 'top' : state.cameraMode,
        dimToolActive: tool !== 'none' ? false : state.dimToolActive,
        showZones: tool !== 'none' ? true : state.showZones,
        zoneVisibility:
          tool !== 'none' && state.zoneVisibility.viewMode === 'clean'
            ? { ...state.zoneVisibility, viewMode: 'overview' }
            : state.zoneVisibility,
      })),

    setZoneViewMode: (mode) =>
      set((state) => {
        if (mode === 'clean') {
          return {
            showZones: false,
            zoneVisibility: {
              ...state.zoneVisibility,
              viewMode: 'clean',
            },
          };
        }
        if (mode === 'overview') {
          return {
            showZones: true,
            zoneVisibility: {
              ...state.zoneVisibility,
              viewMode: 'overview',
              showFill: true,
              showBoundary: true,
              showName: true,
              showDescription: false,
            },
          };
        }
        if (mode === 'detail') {
          return {
            showZones: true,
            zoneVisibility: {
              ...state.zoneVisibility,
              viewMode: 'detail',
              showFill: true,
              showBoundary: true,
              showName: true,
              showDescription: true,
            },
          };
        }
        return {
          showZones: true,
          zoneVisibility: {
            ...state.zoneVisibility,
            viewMode: 'selected',
          },
        };
      }),

    toggleZoneVisibilityFlag: (key) =>
      set((state) => ({
        zoneVisibility: {
          ...state.zoneVisibility,
          [key]: !state.zoneVisibility[key],
        },
      })),

    focusCameraOnZone: (id) => {
      const { layout } = get();
      if (!layout) return;
      const zone = layout.zones.find((z) => z.id === id);
      if (!zone) return;
      const spanMm = Math.max(zone.dimensionsMm.width, zone.dimensionsMm.depth, 1500);
      set((state) => ({
        selection: { kind: 'zone', id },
        cameraFocusTarget: {
          xMm: zone.positionMm.x,
          yMm: 0,
          zMm: zone.positionMm.z,
          spanMm,
          tick: (state.cameraFocusTarget?.tick ?? 0) + 1,
        },
      }));
    },

    addZone: () => {
      const { room, layout } = get();
      if (!room || !layout) return;
      get().pushHistorySnapshot();

      const palette = ['#0ea5e9', '#10b981', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6'];
      const existingIds = new Set(layout.zones.map((z) => z.id));
      let num = layout.zones.length + 1;
      while (existingIds.has(`Z${String(num).padStart(2, '0')}`)) num++;
      const id = `Z${String(num).padStart(2, '0')}`;
      const idx = layout.zones.length;
      const color = palette[idx % palette.length];

      const zone: WorkspaceZone = {
        id,
        name: `Khu vực ${num}`,
        type: 'work',
        description: '',
        shapeType: 'rectangle',
        color,
        opacity: 0.2,
        boundaryColor: color,
        boundaryWidth: 2,
        boundaryStyle: 'dashed',
        positionMm: {
          x: Math.round(room.dimensionsMm.widthX * 0.25 + (idx % 3) * 400),
          z: Math.round(room.dimensionsMm.depthZ * 0.25 + (idx % 3) * 400),
        },
        rotationDeg: 0,
        dimensionsMm: {
          width: 2400,
          depth: 1800,
        },
        visible: true,
        locked: false,
        showFill: true,
        showBoundary: true,
        showLabel: true,
        showDescription: false,
        annotationStyle: 'floating',
        annotationPositionMm: { x: 0, z: 0 },
        annotationHeightMm: 1200,
        calloutAnchorMm: { x: 0, z: 0 },
        pinAnnotation: false,
        notes: '',
      };

      set((state) => ({
        layout: {
          ...layout,
          zones: [...layout.zones, zone],
          updatedAt: new Date().toISOString(),
        },
        selection: { kind: 'zone', id: zone.id },
        editorMode: 'zone',
        showZones: true,
        zoneVisibility:
          state.zoneVisibility.viewMode === 'clean'
            ? { ...state.zoneVisibility, viewMode: 'overview' }
            : state.zoneVisibility,
      }));
      scheduleLayoutSave();
    },

    addRectangleZone: (bounds) => {
      const { layout } = get();
      if (!layout) return;
      get().pushHistorySnapshot();

      const palette = ['#0ea5e9', '#10b981', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6'];
      const existingIds = new Set(layout.zones.map((z) => z.id));
      let num = layout.zones.length + 1;
      while (existingIds.has(`Z${String(num).padStart(2, '0')}`)) num++;
      const id = `Z${String(num).padStart(2, '0')}`;
      const color = palette[layout.zones.length % palette.length];

      const zone: WorkspaceZone = {
        id,
        name: `Khu vực ${num}`,
        type: 'work',
        description: '',
        shapeType: 'rectangle',
        color,
        opacity: 0.2,
        boundaryColor: color,
        boundaryWidth: 2,
        boundaryStyle: 'dashed',
        positionMm: {
          x: Math.round(bounds.centerXMm),
          z: Math.round(bounds.centerZMm),
        },
        rotationDeg: 0,
        dimensionsMm: {
          width: Math.max(300, Math.round(bounds.widthMm)),
          depth: Math.max(300, Math.round(bounds.depthMm)),
        },
        visible: true,
        locked: false,
        showFill: true,
        showBoundary: true,
        showLabel: true,
        showDescription: false,
        annotationStyle: 'floating',
        annotationPositionMm: { x: 0, z: 0 },
        annotationHeightMm: 1200,
        calloutAnchorMm: { x: 0, z: 0 },
        pinAnnotation: false,
        notes: '',
      };

      set({
        layout: {
          ...layout,
          zones: [...layout.zones, zone],
          updatedAt: new Date().toISOString(),
        },
        selection: { kind: 'zone', id: zone.id },
        zoneCreationTool: 'none',
        editorMode: 'zone',
        showZones: true,
      });
      scheduleLayoutSave();
    },

    addPolygonZone: (worldPointsMm) => {
      const { layout } = get();
      if (!layout || worldPointsMm.length < 3) return;
      get().pushHistorySnapshot();

      const palette = ['#0ea5e9', '#10b981', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6'];
      const existingIds = new Set(layout.zones.map((z) => z.id));
      let num = layout.zones.length + 1;
      while (existingIds.has(`Z${String(num).padStart(2, '0')}`)) num++;
      const id = `Z${String(num).padStart(2, '0')}`;
      const color = palette[layout.zones.length % palette.length];

      const bbox = computePolygonBBoxMm(worldPointsMm);
      const localVertices = worldPointsMm.map((p) => ({
        x: Math.round(p.x - bbox.centerX),
        z: Math.round(p.z - bbox.centerZ),
      }));

      const zone: WorkspaceZone = {
        id,
        name: `Khu vực ${num}`,
        type: 'work',
        description: '',
        shapeType: 'polygon',
        color,
        opacity: 0.2,
        boundaryColor: color,
        boundaryWidth: 2,
        boundaryStyle: 'dashed',
        positionMm: {
          x: Math.round(bbox.centerX),
          z: Math.round(bbox.centerZ),
        },
        rotationDeg: 0,
        dimensionsMm: {
          width: Math.max(300, bbox.width),
          depth: Math.max(300, bbox.depth),
        },
        verticesMm: localVertices,
        visible: true,
        locked: false,
        showFill: true,
        showBoundary: true,
        showLabel: true,
        showDescription: false,
        annotationStyle: 'floating',
        annotationPositionMm: { x: 0, z: 0 },
        annotationHeightMm: 1200,
        calloutAnchorMm: { x: 0, z: 0 },
        pinAnnotation: false,
        notes: '',
      };

      set({
        layout: {
          ...layout,
          zones: [...layout.zones, zone],
          updatedAt: new Date().toISOString(),
        },
        selection: { kind: 'zone', id: zone.id },
        zoneCreationTool: 'none',
        editorMode: 'zone',
        showZones: true,
      });
      scheduleLayoutSave();
    },

    duplicateZone: (id) => {
      const { layout } = get();
      if (!layout) return;
      const source = layout.zones.find((z) => z.id === id);
      if (!source) return;
      get().pushHistorySnapshot();

      const existingIds = new Set(layout.zones.map((z) => z.id));
      let num = layout.zones.length + 1;
      while (existingIds.has(`Z${String(num).padStart(2, '0')}`)) num++;
      const newId = `Z${String(num).padStart(2, '0')}`;

      const copy: WorkspaceZone = {
        ...structuredClone(source),
        id: newId,
        name: `${source.name} (Copy)`,
        positionMm: {
          x: source.positionMm.x + 400,
          z: source.positionMm.z + 400,
        },
        locked: false,
      };

      set({
        layout: {
          ...layout,
          zones: [...layout.zones, copy],
          updatedAt: new Date().toISOString(),
        },
        selection: { kind: 'zone', id: copy.id },
        editorMode: 'zone',
        showZones: true,
      });
      scheduleLayoutSave();
    },

    updateZone: (id, patch, pushHistory = true) => {
      const { layout } = get();
      if (!layout) return;
      if (pushHistory) get().pushHistorySnapshot();

      const zones = layout.zones.map((z) => {
        if (z.id !== id) return z;
        const nextVertices = patch.verticesMm ?? z.verticesMm;
        let nextDimensions = patch.dimensionsMm
          ? {
              width: Math.max(300, patch.dimensionsMm.width),
              depth: Math.max(300, patch.dimensionsMm.depth),
            }
          : z.dimensionsMm;

        if (patch.verticesMm && patch.verticesMm.length >= 3) {
          const bbox = computePolygonBBoxMm(patch.verticesMm);
          nextDimensions = {
            width: Math.max(300, bbox.width),
            depth: Math.max(300, bbox.depth),
          };
        }

        return {
          ...z,
          ...patch,
          verticesMm: nextVertices,
          dimensionsMm: nextDimensions,
        };
      });

      set({
        layout: {
          ...layout,
          zones,
          updatedAt: new Date().toISOString(),
        },
      });
      scheduleLayoutSave();
    },

    deleteZone: (id) => {
      const { layout, selection } = get();
      if (!layout) return;
      get().pushHistorySnapshot();
      set({
        layout: {
          ...layout,
          zones: layout.zones.filter((z) => z.id !== id),
          objects: layout.objects.map((o) => (o.zoneId === id ? { ...o, zoneId: null } : o)),
          updatedAt: new Date().toISOString(),
        },
        selection: selection?.kind === 'zone' && selection.id === id ? { kind: 'room' } : selection,
      });
      scheduleLayoutSave();
    },

    addMember: (partial) => {
      const { members } = get();
      const existing = new Set(members.map((m) => m.memberId));
      let n = members.length + 1;
      while (existing.has(`M_${String(n).padStart(2, '0')}`)) n++;
      const memberId = `M_${String(n).padStart(2, '0')}`;

      const profile: MemberProfile = {
        memberId,
        fullName: partial?.fullName || `Thành viên ${n}`,
        role: partial?.role || 'Lab Member',
        researchTeam: partial?.researchTeam || 'Mechatronics',
        profileAvatar: partial?.profileAvatar || '',
        faceTexture: partial?.faceTexture || 'default_male_01',
        characterAsset: partial?.characterAsset || '/assets/characters/lab_member_base.glb',
        height: partial?.height ?? 1700,
        weight: partial?.weight ?? 70,
        bodyWidth: partial?.bodyWidth ?? 460,
        bodyDepth: partial?.bodyDepth ?? 280,
        shirtColor: partial?.shirtColor || '#FFFFFF',
        trousersColor: partial?.trousersColor || '#1E293B',
        shoeColor: partial?.shoeColor || '#18181B',
      };

      set({
        members: [...members, profile],
        selection: { kind: 'member', id: profile.memberId },
      });
      scheduleMembersSave();
      return profile;
    },

    updateMember: (memberId, patch) => {
      set((state) => ({
        members: state.members.map((m) => (m.memberId === memberId ? { ...m, ...patch } : m)),
      }));
      scheduleMembersSave();
    },

    duplicateMember: (memberId) => {
      const source = get().members.find((m) => m.memberId === memberId);
      if (!source) return;
      get().addMember({
        ...structuredClone(source),
        fullName: `${source.fullName} (Copy)`,
      });
    },

    deleteMember: (memberId) => {
      const { layout, members, selection } = get();
      const refs = (layout?.humanInstances ?? []).filter((h) => h.memberId === memberId);
      if (refs.length > 0) {
        return {
          ok: false,
          error: `Không thể xóa ${memberId}: đang có ${refs.length} Human Instance sử dụng thành viên này.`,
        };
      }
      set({
        members: members.filter((m) => m.memberId !== memberId),
        selection: selection?.kind === 'member' && selection.id === memberId ? { kind: 'room' } : selection,
      });
      scheduleMembersSave();
      return { ok: true };
    },

    addHumanFromMember: (memberId, options) => {
      const { room, layout } = get();
      if (!room || !layout) return;
      get().pushHistorySnapshot();

      const currentHumans = layout.humanInstances ?? [];
      const existing = new Set(currentHumans.map((h) => h.instanceId));
      let n = currentHumans.length + 1;
      while (existing.has(`P${String(n).padStart(2, '0')}`)) n++;
      const instanceId = `P${String(n).padStart(2, '0')}`;

      const targetObjectId = options?.targetObjectId ?? null;
      let behaviorId: HumanBehaviorId = options?.behaviorId ?? 'standing';
      let interactionAnchorId: string | null = null;
      let position = {
        x: Math.round(room.dimensionsMm.widthX * 0.45 + ((n - 1) % 4) * 600),
        y: 0,
        z: Math.round(room.dimensionsMm.depthZ * 0.45),
      };
      let rotation = { x: 0, y: 0, z: 0 };

      const draft: HumanInstance = {
        instanceId,
        memberId,
        position,
        rotation,
        behaviorId,
        targetObjectId,
        interactionAnchorId,
        manualOffsetMm: { x: 0, y: 0, z: 0 },
        animationEnabled: false,
        animationSpeed: 1,
        dimensionsLocked: false,
        positionLocked: false,
        visible: true,
      };

      if (targetObjectId) {
        const target = layout.objects.find((o) => o.id === targetObjectId);
        if (target) {
          const anchors = getObjectInteractionAnchors(target);
          if (anchors[0]) {
            draft.interactionAnchorId = anchors[0].anchorId;
            if (!options?.behaviorId) {
              draft.behaviorId = getSuggestedBehaviorForAnchor(anchors[0], 'standing');
            }
          }
          const resolved = resolveHumanWorldTransform(draft, layout.objects);
          draft.position = resolved.position;
          draft.rotation = resolved.rotation;
        }
      }

      set({
        layout: {
          ...layout,
          humanInstances: [...currentHumans, draft],
          updatedAt: new Date().toISOString(),
        },
        selection: { kind: 'human', id: draft.instanceId },
      });
      scheduleLayoutSave();
    },

    updateHumanInstance: (instanceId, patch, pushHistory = true) => {
      const { layout } = get();
      if (!layout) return;
      if (pushHistory) get().pushHistorySnapshot();

      const nextHumans = (layout.humanInstances ?? []).map((h) => {
        if (h.instanceId !== instanceId) return h;
        const merged: HumanInstance = {
          ...h,
          ...patch,
          position: h.positionLocked && patch.position ? h.position : patch.position ?? h.position,
        };
        if (merged.targetObjectId && (patch.interactionAnchorId !== undefined || patch.manualOffsetMm !== undefined)) {
          const resolved = resolveHumanWorldTransform(merged, layout.objects);
          merged.position = resolved.position;
          merged.rotation = resolved.rotation;
        }
        return merged;
      });

      set({
        layout: {
          ...layout,
          humanInstances: nextHumans,
          updatedAt: new Date().toISOString(),
        },
      });
      scheduleLayoutSave();
    },

    duplicateHumanInstance: (instanceId) => {
      const { layout } = get();
      if (!layout) return;
      const currentHumans = layout.humanInstances ?? [];
      const source = currentHumans.find((h) => h.instanceId === instanceId);
      if (!source) return;
      get().pushHistorySnapshot();

      const existing = new Set(currentHumans.map((h) => h.instanceId));
      let n = currentHumans.length + 1;
      while (existing.has(`P${String(n).padStart(2, '0')}`)) n++;
      const newId = `P${String(n).padStart(2, '0')}`;

      const copy: HumanInstance = {
        ...structuredClone(source),
        instanceId: newId,
        targetObjectId: null,
        interactionAnchorId: null,
        position: {
          x: source.position.x + 450,
          y: source.position.y,
          z: source.position.z + 300,
        },
        positionLocked: false,
      };

      set({
        layout: {
          ...layout,
          humanInstances: [...currentHumans, copy],
          updatedAt: new Date().toISOString(),
        },
        selection: { kind: 'human', id: copy.instanceId },
      });
      scheduleLayoutSave();
    },

    deleteHumanInstance: (instanceId) => {
      const { layout, selection } = get();
      if (!layout) return;
      get().pushHistorySnapshot();
      set({
        layout: {
          ...layout,
          humanInstances: (layout.humanInstances ?? []).filter((h) => h.instanceId !== instanceId),
          updatedAt: new Date().toISOString(),
        },
        selection: selection?.kind === 'human' && selection.id === instanceId ? { kind: 'room' } : selection,
      });
      scheduleLayoutSave();
    },

    assignHumanTarget: (instanceId, targetObjectId, anchorId = null) => {
      const { layout } = get();
      if (!layout) return;
      get().pushHistorySnapshot();

      const nextHumans = (layout.humanInstances ?? []).map((h) => {
        if (h.instanceId !== instanceId) return h;
        if (!targetObjectId) {
          return { ...h, targetObjectId: null, interactionAnchorId: null };
        }
        const target = layout.objects.find((o) => o.id === targetObjectId);
        if (!target) return h;
        const anchors = getObjectInteractionAnchors(target);
        const chosen = anchors.find((a) => a.anchorId === anchorId) ?? anchors[0];
        const nextInst: HumanInstance = {
          ...h,
          targetObjectId,
          interactionAnchorId: chosen?.anchorId ?? null,
          behaviorId: chosen ? getSuggestedBehaviorForAnchor(chosen, h.behaviorId) : h.behaviorId,
        };
        const resolved = resolveHumanWorldTransform(nextInst, layout.objects);
        return {
          ...nextInst,
          position: resolved.position,
          rotation: resolved.rotation,
        };
      });

      set({
        layout: {
          ...layout,
          humanInstances: nextHumans,
          updatedAt: new Date().toISOString(),
        },
      });
      scheduleLayoutSave();
    },

    undo: () => {
      const { past, future, room, layout } = get();
      if (past.length === 0 || !room || !layout) return;
      const previous = past[past.length - 1];
      const currentSnap = cloneSnapshot(room, layout);
      set({
        room: previous.room,
        layout: previous.layout,
        past: past.slice(0, -1),
        future: [currentSnap, ...future].slice(0, MAX_HISTORY),
      });
      scheduleRoomSave();
      scheduleLayoutSave();
    },

    redo: () => {
      const { past, future, room, layout } = get();
      if (future.length === 0 || !room || !layout) return;
      const next = future[0];
      const currentSnap = cloneSnapshot(room, layout);
      set({
        room: next.room,
        layout: next.layout,
        past: [...past, currentSnap].slice(-MAX_HISTORY),
        future: future.slice(1),
      });
      scheduleRoomSave();
      scheduleLayoutSave();
    },

    exportBundleJson: () => {
      const { room, layout } = get();
      return JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          unit: 'mm',
          room,
          layout,
        },
        null,
        2
      );
    },

    importBundleJson: async (rawJson) => {
      const parsed = JSON.parse(rawJson);
      const { room, layout } = get();
      if (!room || !layout) return;
      get().pushHistorySnapshot();

      let nextRoom = room;
      let nextLayout = layout;

      if (parsed.room && parsed.room.dimensionsMm) {
        nextRoom = { ...room, ...parsed.room, updatedAt: new Date().toISOString() };
      }

      if (parsed.layout && Array.isArray(parsed.layout.objects)) {
        nextLayout = {
          ...layout,
          ...parsed.layout,
          zones: Array.isArray(parsed.layout.zones) ? parsed.layout.zones : [],
          layoutId: layout.layoutId,
          updatedAt: new Date().toISOString(),
        };
      } else if (Array.isArray(parsed.objects)) {
        nextLayout = {
          ...layout,
          ...parsed,
          zones: Array.isArray(parsed.zones) ? parsed.zones : [],
          layoutId: layout.layoutId,
          updatedAt: new Date().toISOString(),
        };
      } else {
        throw new Error('JSON does not contain valid layout objects.');
      }

      set({ room: nextRoom, layout: nextLayout, selection: { kind: 'room' } });
      await get().saveNow();
    },
  };
});
