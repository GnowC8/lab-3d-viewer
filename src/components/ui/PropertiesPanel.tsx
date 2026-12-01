import { useEffect, useState } from 'react';
import { Copy, Lock, RotateCcw, RotateCw, Trash2, Unlock, X } from 'lucide-react';
import { useLabStore } from '../../store/useLabStore';
import { HumanPropertiesSection } from './HumanPropertiesSection';
import {
  checkTableFootprintOverflow,
  findSupportingTableSurface,
  getHostSurfaceElevationMm,
} from '../../utils/surfacePlacement';
import type {
  AxisLockState,
  BowlFeederParams,
  DeskMaterialConfig,
  DeskMaterialPresetId,
  DimensionLockState,
  DoubleDoorCabinetParams,
  PositionVerificationStatus,
  VerificationStatus,
  ZoneAnnotationStyle,
  ZoneBoundaryStyle,
  ZoneType,
} from '../../types/lab';
import {
  ZONE_TYPE_LABELS,
  computeZoneAreaM2,
  computeZonePerimeterM,
  getZoneLocalPolygonMm,
  isPolygonSelfIntersecting,
} from '../../utils/zoneGeometry';

type ActiveDeskPresetId = 'wooden_desk' | 'green_desk' | 'grey_desk';

const DESK_MATERIAL_PRESETS: Record<
  ActiveDeskPresetId,
  { label: string; config: DeskMaterialConfig }
> = {
  wooden_desk: {
    label: 'Wooden Desk',
    config: {
      preset: 'wooden_desk',
      tabletopColor: '#D9B477',
      sidePanelColor: '#CBA66D',
      modestyPanelColor: '#CBA66D',
      linkPanelColors: true,
    },
  },
  green_desk: {
    label: 'Green Desk',
    config: {
      preset: 'green_desk',
      tabletopColor: '#D9B477',
      sidePanelColor: '#709B90',
      modestyPanelColor: '#709B90',
      linkPanelColors: true,
    },
  },
  grey_desk: {
    label: 'Grey Desk',
    config: {
      preset: 'grey_desk',
      tabletopColor: '#D5D8DC',
      sidePanelColor: '#505B64',
      modestyPanelColor: '#505B64',
      linkPanelColors: true,
    },
  },
};

function normalizeHex(raw: string): string | null {
  const trimmed = raw.trim();
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  return /^#[0-9A-Fa-f]{6}$/.test(withHash) ? withHash.toUpperCase() : null;
}

function ColorAndHexField({
  label,
  value,
  disabled = false,
  hint,
  onChange,
}: {
  label: string;
  value: string;
  disabled?: boolean;
  hint?: string;
  onChange: (hex: string) => void;
}) {
  const [draft, setDraft] = useState(value.toUpperCase());

  useEffect(() => {
    setDraft(value.toUpperCase());
  }, [value]);

  return (
    <div className="prop-row">
      <div className="dim-label-row" style={{ marginBottom: 4 }}>
        <label className="prop-label" style={{ marginBottom: 0 }}>
          {label}
        </label>
        {hint && (
          <span style={{ fontSize: 10, color: '#64748b' }}>{hint}</span>
        )}
      </div>
      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
        <input
          type="color"
          className="prop-input"
          aria-label={`${label} Picker`}
          style={{ width: 34, height: 28, padding: 2, flexShrink: 0 }}
          value={normalizeHex(value) ?? '#D5D8DC'}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
        />
        <input
          type="text"
          className="prop-input mono"
          aria-label={`${label} HEX`}
          value={draft}
          disabled={disabled}
          maxLength={7}
          placeholder="#RRGGBB"
          onChange={(e) => {
            const next = e.target.value;
            setDraft(next);
            const valid = normalizeHex(next);
            if (valid) onChange(valid);
          }}
          onBlur={() => {
            const valid = normalizeHex(draft);
            if (valid) {
              setDraft(valid);
              if (valid !== value.toUpperCase()) onChange(valid);
            } else {
              setDraft(value.toUpperCase());
            }
          }}
        />
      </div>
    </div>
  );
}

function NumericField({
  label,
  value,
  min = 0,
  step = 50,
  disabled = false,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  step?: number;
  disabled?: boolean;
  onChange: (val: number) => void;
}) {
  return (
    <div>
      <label className="prop-label">{label}</label>
      <input
        type="number"
        className="prop-input mono"
        value={Number.isFinite(value) ? value : 0}
        min={min}
        step={step}
        disabled={disabled}
        onChange={(e) => {
          const parsed = Number(e.target.value);
          if (!Number.isNaN(parsed)) onChange(parsed);
        }}
      />
    </div>
  );
}

export function PropertiesPanel() {
  const room = useLabStore((s) => s.room);
  const layout = useLabStore((s) => s.layout);
  const members = useLabStore((s) => s.members);
  const selection = useLabStore((s) => s.selection);

  const updateRoom = useLabStore((s) => s.updateRoom);
  const updateRoomDimensions = useLabStore((s) => s.updateRoomDimensions);
  const updateObject = useLabStore((s) => s.updateObject);
  const duplicateObject = useLabStore((s) => s.duplicateObject);
  const deleteObject = useLabStore((s) => s.deleteObject);
  const rotateObjectBy = useLabStore((s) => s.rotateObjectBy);
  const updateZone = useLabStore((s) => s.updateZone);
  const duplicateZone = useLabStore((s) => s.duplicateZone);
  const deleteZone = useLabStore((s) => s.deleteZone);
  const focusCameraOnZone = useLabStore((s) => s.focusCameraOnZone);
  const toggleViewOption = useLabStore((s) => s.toggleViewOption);

  const selectedObject =
    selection?.kind === 'object' ? layout?.objects.find((o) => o.id === selection.id) ?? null : null;
  const selectedZone =
    selection?.kind === 'zone' ? layout?.zones.find((z) => z.id === selection.id) ?? null : null;
  const selectedHuman =
    selection?.kind === 'human'
      ? (layout?.humanInstances ?? []).find((h) => h.instanceId === selection.id) ?? null
      : null;
  const selectedMember = selectedHuman
    ? members.find((m) => m.memberId === selectedHuman.memberId) ?? null
    : selection?.kind === 'member'
    ? members.find((m) => m.memberId === selection.id) ?? null
    : null;

  return (
    <aside className="side-panel right">
      <div className="panel-header">
        <span>
          {selectedObject
            ? 'Object Properties'
            : selectedZone
            ? 'Zone Properties'
            : selectedHuman || selectedMember
            ? 'Human Properties'
            : 'Room Properties'}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontFamily: 'monospace', fontSize: 10, color: '#64748b' }}>Unit: mm</span>
          <button
            type="button"
            className="icon-btn"
            title="Close Properties Panel"
            onClick={() => toggleViewOption('showPropertiesPanel')}
          >
            <X size={13} />
          </button>
        </div>
      </div>

      <div className="panel-scroll">
        {/* OBJECT PROPERTIES */}
        {selectedObject && (
          <>
            <div className="prop-group">
              <div className="prop-group-title">Identity & Status</div>
              <div className="prop-row">
                <label className="prop-label">Name</label>
                <input
                  className="prop-input"
                  value={selectedObject.name}
                  onChange={(e) => updateObject(selectedObject.id, { name: e.target.value })}
                />
              </div>
              <div className="prop-grid-2 prop-row">
                <div>
                  <label className="prop-label">Object ID</label>
                  <input className="prop-input mono" value={selectedObject.id} readOnly />
                </div>
                <div>
                  <label className="prop-label">Dim. Status</label>
                  <select
                    className="prop-select"
                    value={selectedObject.verificationStatus}
                    onChange={(e) =>
                      updateObject(selectedObject.id, {
                        verificationStatus: e.target.value as VerificationStatus,
                      })
                    }
                  >
                    <option value="measured">measured</option>
                    <option value="estimated">estimated</option>
                    <option value="unknown">unknown</option>
                  </select>
                </div>
              </div>
              <div className="prop-row">
                <label className="prop-label">Position / Placement Status</label>
                <select
                  className="prop-select"
                  value={selectedObject.positionVerificationStatus || 'estimated'}
                  onChange={(e) =>
                    updateObject(selectedObject.id, {
                      positionVerificationStatus: e.target.value as PositionVerificationStatus,
                    })
                  }
                >
                  <option value="confirmed">confirmed</option>
                  <option value="measured">measured (verified)</option>
                  <option value="estimated">estimated (preliminary)</option>
                  <option value="unknown">unknown</option>
                </select>
              </div>
              <div className="prop-grid-2">
                <div>
                  <label className="prop-label">Color</label>
                  <input
                    type="color"
                    className="prop-input"
                    style={{ height: 28, padding: 2 }}
                    value={selectedObject.color}
                    onChange={(e) => updateObject(selectedObject.id, { color: e.target.value })}
                  />
                </div>
                <div>
                  <label className="prop-label">Workspace Zone</label>
                  <select
                    className="prop-select"
                    value={selectedObject.zoneId || ''}
                    onChange={(e) =>
                      updateObject(selectedObject.id, { zoneId: e.target.value || null })
                    }
                  >
                    <option value="">None</option>
                    {layout?.zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="prop-group">
              <div className="prop-group-title">Dimensions (mm)</div>
              {(() => {
                const dimLock: DimensionLockState = {
                  width: Boolean(selectedObject.dimensionLock?.width),
                  depth: Boolean(selectedObject.dimensionLock?.depth),
                  height: Boolean(selectedObject.dimensionLock?.height),
                };

                const toggleDimLock = (axis: keyof DimensionLockState) => {
                  updateObject(selectedObject.id, {
                    dimensionLock: { ...dimLock, [axis]: !dimLock[axis] },
                  });
                };

                return (
                  <>
                    <div className="prop-grid-3 prop-row">
                      <div>
                        <div className="dim-label-row">
                          <label className="prop-label" style={{ marginBottom: 0 }}>
                            Width (X)
                          </label>
                          <button
                            type="button"
                            className={`dim-lock-btn ${dimLock.width ? 'locked' : ''}`}
                            disabled={selectedObject.locked}
                            title={dimLock.width ? 'Unlock Width' : 'Lock Width'}
                            aria-label="Toggle Width Lock"
                            onClick={() => toggleDimLock('width')}
                          >
                            {dimLock.width ? <Lock size={11} /> : <Unlock size={11} />}
                          </button>
                        </div>
                        <input
                          type="number"
                          className="prop-input mono"
                          aria-label="Width (X)"
                          value={selectedObject.dimensionsMm.width}
                          min={50}
                          step={50}
                          disabled={selectedObject.locked || dimLock.width}
                          onChange={(e) => {
                            const width = Number(e.target.value);
                            if (!Number.isNaN(width)) {
                              updateObject(selectedObject.id, {
                                dimensionsMm: { ...selectedObject.dimensionsMm, width },
                              });
                            }
                          }}
                        />
                      </div>

                      <div>
                        <div className="dim-label-row">
                          <label className="prop-label" style={{ marginBottom: 0 }}>
                            Depth (Z)
                          </label>
                          <button
                            type="button"
                            className={`dim-lock-btn ${dimLock.depth ? 'locked' : ''}`}
                            disabled={selectedObject.locked}
                            title={dimLock.depth ? 'Unlock Depth' : 'Lock Depth'}
                            aria-label="Toggle Depth Lock"
                            onClick={() => toggleDimLock('depth')}
                          >
                            {dimLock.depth ? <Lock size={11} /> : <Unlock size={11} />}
                          </button>
                        </div>
                        <input
                          type="number"
                          className="prop-input mono"
                          aria-label="Depth (Z)"
                          value={selectedObject.dimensionsMm.depth}
                          min={50}
                          step={50}
                          disabled={selectedObject.locked || dimLock.depth}
                          onChange={(e) => {
                            const depth = Number(e.target.value);
                            if (!Number.isNaN(depth)) {
                              updateObject(selectedObject.id, {
                                dimensionsMm: { ...selectedObject.dimensionsMm, depth },
                              });
                            }
                          }}
                        />
                      </div>

                      <div>
                        <div className="dim-label-row">
                          <label className="prop-label" style={{ marginBottom: 0 }}>
                            Height (Y)
                          </label>
                          <button
                            type="button"
                            className={`dim-lock-btn ${dimLock.height ? 'locked' : ''}`}
                            disabled={selectedObject.locked}
                            title={dimLock.height ? 'Unlock Height' : 'Lock Height'}
                            aria-label="Toggle Height Lock"
                            onClick={() => toggleDimLock('height')}
                          >
                            {dimLock.height ? <Lock size={11} /> : <Unlock size={11} />}
                          </button>
                        </div>
                        <input
                          type="number"
                          className="prop-input mono"
                          aria-label="Height (Y)"
                          value={selectedObject.dimensionsMm.height}
                          min={50}
                          step={50}
                          disabled={selectedObject.locked || dimLock.height}
                          onChange={(e) => {
                            const height = Number(e.target.value);
                            if (!Number.isNaN(height)) {
                              updateObject(selectedObject.id, {
                                dimensionsMm: { ...selectedObject.dimensionsMm, height },
                              });
                            }
                          }}
                        />
                      </div>
                    </div>

                    <div className="prop-grid-2">
                      <button
                        type="button"
                        className="axis-quick-btn"
                        disabled={selectedObject.locked}
                        onClick={() =>
                          updateObject(selectedObject.id, {
                            dimensionLock: { width: true, depth: true, height: true },
                          })
                        }
                      >
                        Fix Dimensions
                      </button>
                      <button
                        type="button"
                        className="axis-quick-btn"
                        disabled={selectedObject.locked}
                        onClick={() =>
                          updateObject(selectedObject.id, {
                            dimensionLock: { width: false, depth: false, height: false },
                          })
                        }
                      >
                        Unlock Dimensions
                      </button>
                    </div>

                    {selectedObject.type === 'drawer_cabinet' && (() => {
                      const currentCount =
                        selectedObject.drawerCount ??
                        Math.max(1, Math.round(selectedObject.dimensionsMm.height / 330));
                      return (
                        <div className="axis-lock-section" style={{ marginTop: 8 }}>
                          <div className="axis-lock-header">
                            <span className="prop-label" style={{ marginBottom: 0 }}>
                              Modular Drawers (330 mm/module)
                            </span>
                            <span className="axis-lock-allowed">
                              {currentCount} × 330 = {currentCount * 330} mm
                            </span>
                          </div>
                          <div className="prop-grid-3 prop-row" style={{ alignItems: 'center' }}>
                            <button
                              type="button"
                              className="axis-quick-btn"
                              aria-label="Decrease Drawers"
                              disabled={selectedObject.locked || dimLock.height || currentCount <= 1}
                              onClick={() =>
                                updateObject(selectedObject.id, {
                                  drawerCount: Math.max(1, currentCount - 1),
                                })
                              }
                            >
                              -
                            </button>
                            <div
                              style={{
                                textAlign: 'center',
                                fontFamily: 'var(--font-mono)',
                                fontWeight: 600,
                                fontSize: 12,
                              }}
                            >
                              {currentCount}
                            </div>
                            <button
                              type="button"
                              className="axis-quick-btn"
                              aria-label="Increase Drawers"
                              disabled={selectedObject.locked || dimLock.height || currentCount >= 12}
                              onClick={() =>
                                updateObject(selectedObject.id, {
                                  drawerCount: Math.min(12, currentCount + 1),
                                })
                              }
                            >
                              +
                            </button>
                          </div>
                          <div className="prop-grid-2">
                            <button
                              type="button"
                              className={`axis-quick-btn ${
                                selectedObject.dimensionsMm.width === 470 ? 'preset-active' : ''
                              }`}
                              disabled={selectedObject.locked || dimLock.width}
                              onClick={() =>
                                updateObject(selectedObject.id, {
                                  dimensionsMm: { ...selectedObject.dimensionsMm, width: 470 },
                                })
                              }
                            >
                              Width 470 mm
                            </button>
                            <button
                              type="button"
                              className={`axis-quick-btn ${
                                selectedObject.dimensionsMm.width === 570 ? 'preset-active' : ''
                              }`}
                              disabled={selectedObject.locked || dimLock.width}
                              onClick={() =>
                                updateObject(selectedObject.id, {
                                  dimensionsMm: { ...selectedObject.dimensionsMm, width: 570 },
                                })
                              }
                            >
                              Width 570 mm
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                    {selectedObject.type === 'integrated_desk_bench' && (() => {
                      const benchParams = selectedObject.integratedBenchParams ?? {
                        benchHeightMm: 450,
                        benchDepthMm: 250,
                        woodThicknessMm: 25,
                      };
                      return (
                        <div className="axis-lock-section" style={{ marginTop: 8 }}>
                          <div className="axis-lock-header">
                            <span className="prop-label" style={{ marginBottom: 0 }}>
                              Integrated Bench & Wood (mm)
                            </span>
                          </div>
                          <div className="prop-grid-3">
                            <NumericField
                              label="Bench H"
                              value={benchParams.benchHeightMm}
                              min={200}
                              step={10}
                              disabled={selectedObject.locked || dimLock.height}
                              onChange={(benchHeightMm) =>
                                updateObject(selectedObject.id, {
                                  integratedBenchParams: { ...benchParams, benchHeightMm },
                                })
                              }
                            />
                            <NumericField
                              label="Bench D"
                              value={benchParams.benchDepthMm}
                              min={160}
                              step={10}
                              disabled={selectedObject.locked || dimLock.depth}
                              onChange={(benchDepthMm) =>
                                updateObject(selectedObject.id, {
                                  integratedBenchParams: { ...benchParams, benchDepthMm },
                                })
                              }
                            />
                            <NumericField
                              label="Wood Thick"
                              value={benchParams.woodThicknessMm}
                              min={15}
                              step={5}
                              disabled={selectedObject.locked}
                              onChange={(woodThicknessMm) =>
                                updateObject(selectedObject.id, {
                                  integratedBenchParams: { ...benchParams, woodThicknessMm },
                                })
                              }
                            />
                          </div>
                        </div>
                      );
                    })()}
                    {selectedObject.type === 'bowl_feeder_vision_system' && (() => {
                      const bf: BowlFeederParams = selectedObject.bowlFeederParams ?? {
                        bowlDiameterMm: 330,
                        bowlHeightMm: 300,
                        standHeightMm: 650,
                        armLengthMm: 300,
                        standOffsetMm: 350,
                        cameraPositionMm: { x: 0, y: 600, z: 0 },
                        cameraRotationDeg: { x: -90, y: 0, z: 0 },
                        cameraPreset: 'top_down',
                        cameraVisible: true,
                        trayVisible: true,
                      };
                      const updateBf = (patch: Partial<BowlFeederParams>) => {
                        updateObject(selectedObject.id, {
                          bowlFeederParams: { ...bf, ...patch },
                        });
                      };
                      return (
                        <div className="axis-lock-section" style={{ marginTop: 8 }}>
                          <div className="axis-lock-header">
                            <span className="prop-label" style={{ marginBottom: 0 }}>
                              Bowl Feeder & Vision
                            </span>
                          </div>
                          <div className="prop-grid-3 prop-row">
                            <NumericField
                              label="Bowl Ø"
                              value={bf.bowlDiameterMm}
                              min={120}
                              step={10}
                              disabled={selectedObject.locked}
                              onChange={(bowlDiameterMm) => updateBf({ bowlDiameterMm })}
                            />
                            <NumericField
                              label="Bowl H"
                              value={bf.bowlHeightMm}
                              min={120}
                              step={10}
                              disabled={selectedObject.locked}
                              onChange={(bowlHeightMm) => updateBf({ bowlHeightMm })}
                            />
                            <NumericField
                              label="Stand H"
                              value={bf.standHeightMm}
                              min={250}
                              step={10}
                              disabled={selectedObject.locked}
                              onChange={(standHeightMm) => updateBf({ standHeightMm })}
                            />
                          </div>
                          <div className="prop-grid-2 prop-row">
                            <NumericField
                              label="Arm Len"
                              value={bf.armLengthMm}
                              min={100}
                              step={10}
                              disabled={selectedObject.locked}
                              onChange={(armLengthMm) => updateBf({ armLengthMm })}
                            />
                            <NumericField
                              label="Stand Offset"
                              value={bf.standOffsetMm}
                              min={180}
                              step={10}
                              disabled={selectedObject.locked}
                              onChange={(standOffsetMm) => updateBf({ standOffsetMm })}
                            />
                          </div>
                          <div className="prop-grid-2 prop-row">
                            <button
                              type="button"
                              className={`axis-quick-btn ${
                                bf.cameraPreset === 'top_down' ? 'preset-active' : ''
                              }`}
                              disabled={selectedObject.locked}
                              onClick={() =>
                                updateBf({
                                  cameraPreset: 'top_down',
                                  cameraPositionMm: { x: 0, y: Math.max(400, bf.standHeightMm - 40), z: 0 },
                                  cameraRotationDeg: { x: -90, y: 0, z: 0 },
                                })
                              }
                            >
                              Top-down View
                            </button>
                            <button
                              type="button"
                              className={`axis-quick-btn ${
                                bf.cameraPreset === 'oblique' ? 'preset-active' : ''
                              }`}
                              disabled={selectedObject.locked}
                              onClick={() =>
                                updateBf({
                                  cameraPreset: 'oblique',
                                  cameraPositionMm: { x: 140, y: Math.max(380, bf.standHeightMm - 80), z: 180 },
                                  cameraRotationDeg: { x: -55, y: 25, z: 0 },
                                })
                              }
                            >
                              Oblique View
                            </button>
                          </div>
                          <div className="prop-grid-3 prop-row">
                            <NumericField
                              label="Cam X"
                              value={bf.cameraPositionMm.x}
                              min={-1000}
                              step={10}
                              disabled={selectedObject.locked}
                              onChange={(x) =>
                                updateBf({
                                  cameraPreset: 'custom',
                                  cameraPositionMm: { ...bf.cameraPositionMm, x },
                                })
                              }
                            />
                            <NumericField
                              label="Cam Y"
                              value={bf.cameraPositionMm.y}
                              min={100}
                              step={10}
                              disabled={selectedObject.locked}
                              onChange={(y) =>
                                updateBf({
                                  cameraPreset: 'custom',
                                  cameraPositionMm: { ...bf.cameraPositionMm, y },
                                })
                              }
                            />
                            <NumericField
                              label="Cam Z"
                              value={bf.cameraPositionMm.z}
                              min={-1000}
                              step={10}
                              disabled={selectedObject.locked}
                              onChange={(z) =>
                                updateBf({
                                  cameraPreset: 'custom',
                                  cameraPositionMm: { ...bf.cameraPositionMm, z },
                                })
                              }
                            />
                          </div>
                          <div className="prop-grid-3 prop-row">
                            <NumericField
                              label="Cam RotX"
                              value={bf.cameraRotationDeg.x}
                              min={-180}
                              step={5}
                              disabled={selectedObject.locked}
                              onChange={(x) =>
                                updateBf({
                                  cameraPreset: 'custom',
                                  cameraRotationDeg: { ...bf.cameraRotationDeg, x },
                                })
                              }
                            />
                            <NumericField
                              label="Cam RotY"
                              value={bf.cameraRotationDeg.y}
                              min={-180}
                              step={5}
                              disabled={selectedObject.locked}
                              onChange={(y) =>
                                updateBf({
                                  cameraPreset: 'custom',
                                  cameraRotationDeg: { ...bf.cameraRotationDeg, y },
                                })
                              }
                            />
                            <NumericField
                              label="Cam RotZ"
                              value={bf.cameraRotationDeg.z}
                              min={-180}
                              step={5}
                              disabled={selectedObject.locked}
                              onChange={(z) =>
                                updateBf({
                                  cameraPreset: 'custom',
                                  cameraRotationDeg: { ...bf.cameraRotationDeg, z },
                                })
                              }
                            />
                          </div>
                          <div className="prop-grid-2">
                            <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11 }}>
                              <input
                                type="checkbox"
                                checked={bf.cameraVisible}
                                onChange={(e) => updateBf({ cameraVisible: e.target.checked })}
                              />
                              <span>Show Camera</span>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11 }}>
                              <input
                                type="checkbox"
                                checked={bf.trayVisible}
                                onChange={(e) => updateBf({ trayVisible: e.target.checked })}
                              />
                              <span>Show Tray</span>
                            </label>
                          </div>
                        </div>
                      );
                    })()}

                    {selectedObject.type === 'double_door_steel_cabinet' && (() => {
                      const ddc: DoubleDoorCabinetParams = selectedObject.doubleDoorCabinetParams ?? {
                        modules: [{ leftDoorWidthMm: 450, rightDoorWidthMm: 450 }],
                      };
                      const count = ddc.modules.length;
                      const setModules = (nextMods: DoubleDoorCabinetParams['modules']) => {
                        updateObject(selectedObject.id, {
                          doubleDoorCabinetParams: { modules: nextMods },
                        });
                      };
                      return (
                        <div className="axis-lock-section" style={{ marginTop: 8 }}>
                          <div className="axis-lock-header">
                            <span className="prop-label" style={{ marginBottom: 0 }}>
                              Double-Door Modules ({count})
                            </span>
                            <span className="axis-lock-allowed">
                              W: {selectedObject.dimensionsMm.width} mm
                            </span>
                          </div>
                          <div className="prop-grid-3 prop-row" style={{ alignItems: 'center' }}>
                            <button
                              type="button"
                              className="axis-quick-btn"
                              aria-label="Remove Cabinet Module"
                              disabled={selectedObject.locked || dimLock.width || count <= 1}
                              onClick={() => setModules(ddc.modules.slice(0, -1))}
                            >
                              -
                            </button>
                            <div style={{ textAlign: 'center', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                              {count}
                            </div>
                            <button
                              type="button"
                              className="axis-quick-btn"
                              aria-label="Add Cabinet Module"
                              disabled={selectedObject.locked || dimLock.width || count >= 8}
                              onClick={() =>
                                setModules([
                                  ...ddc.modules,
                                  { ...ddc.modules[ddc.modules.length - 1] },
                                ])
                              }
                            >
                              +
                            </button>
                          </div>
                          {ddc.modules.map((mod, idx) => (
                            <div key={idx} className="prop-grid-2" style={{ marginBottom: 4 }}>
                              <NumericField
                                label={`M${idx + 1} Left Door`}
                                value={mod.leftDoorWidthMm}
                                min={200}
                                step={10}
                                disabled={selectedObject.locked || dimLock.width}
                                onChange={(leftDoorWidthMm) => {
                                  const next = ddc.modules.map((m, i) =>
                                    i === idx ? { ...m, leftDoorWidthMm } : m
                                  );
                                  setModules(next);
                                }}
                              />
                              <NumericField
                                label={`M${idx + 1} Right Door`}
                                value={mod.rightDoorWidthMm}
                                min={200}
                                step={10}
                                disabled={selectedObject.locked || dimLock.width}
                                onChange={(rightDoorWidthMm) => {
                                  const next = ddc.modules.map((m, i) =>
                                    i === idx ? { ...m, rightDoorWidthMm } : m
                                  );
                                  setModules(next);
                                }}
                              />
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </>
                );
              })()}
            </div>

            {selectedObject.type === 'desk_parametric' && (
              <div className="prop-group">
                <div className="prop-group-title">Materials</div>
                {(() => {
                  const mats: DeskMaterialConfig = selectedObject.materials || {
                    ...DESK_MATERIAL_PRESETS.wooden_desk.config,
                  };
                  const isLinked = mats.linkPanelColors !== false;
                  const activePreset: DeskMaterialPresetId =
                    mats.preset === 'natural_wood'
                      ? 'wooden_desk'
                      : mats.preset === 'green_panel'
                      ? 'green_desk'
                      : mats.preset === 'grey_panel'
                      ? 'grey_desk'
                      : mats.preset;

                  const applyMaterials = (next: DeskMaterialConfig) => {
                    updateObject(selectedObject.id, {
                      materials: next,
                      color: next.tabletopColor,
                    });
                  };

                  return (
                    <>
                      <div className="prop-grid-3 prop-row">
                        {(
                          Object.entries(DESK_MATERIAL_PRESETS) as [
                            ActiveDeskPresetId,
                            { label: string; config: DeskMaterialConfig },
                          ][]
                        ).map(([key, item]) => (
                          <button
                            key={key}
                            type="button"
                            className={`axis-quick-btn ${activePreset === key ? 'preset-active' : ''}`}
                            onClick={() =>
                              applyMaterials({
                                ...item.config,
                                linkPanelColors: isLinked,
                              })
                            }
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>

                      <div className="prop-row" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <input
                          id="link-panel-colors"
                          type="checkbox"
                          checked={isLinked}
                          onChange={(e) => {
                            const nextLinked = e.target.checked;
                            applyMaterials({
                              ...mats,
                              linkPanelColors: nextLinked,
                              modestyPanelColor: nextLinked ? mats.sidePanelColor : mats.modestyPanelColor,
                            });
                          }}
                        />
                        <label
                          htmlFor="link-panel-colors"
                          className="prop-label"
                          style={{ marginBottom: 0, cursor: 'pointer' }}
                        >
                          Link Panel Colors (sync modesty with side panels)
                        </label>
                      </div>

                      <ColorAndHexField
                        label="Tabletop Color"
                        value={mats.tabletopColor}
                        onChange={(hex) =>
                          applyMaterials({
                            ...mats,
                            preset: 'custom',
                            tabletopColor: hex,
                          })
                        }
                      />

                      <ColorAndHexField
                        label="Side Panel Color"
                        value={mats.sidePanelColor}
                        onChange={(hex) =>
                          applyMaterials({
                            ...mats,
                            preset: 'custom',
                            sidePanelColor: hex,
                            modestyPanelColor: isLinked ? hex : mats.modestyPanelColor,
                          })
                        }
                      />

                      <ColorAndHexField
                        label="Modesty Panel Color"
                        value={isLinked ? mats.sidePanelColor : mats.modestyPanelColor}
                        disabled={isLinked}
                        hint={isLinked ? 'Linked to Side Panels' : undefined}
                        onChange={(hex) =>
                          applyMaterials({
                            ...mats,
                            preset: 'custom',
                            linkPanelColors: false,
                            modestyPanelColor: hex,
                          })
                        }
                      />
                    </>
                  );
                })()}
              </div>
            )}

            {selectedObject.templateId === 'fan_standing' && (
              <div className="prop-group">
                <div className="prop-group-title">Fan Materials</div>
                <div className="prop-grid-2">
                  <div>
                    <label className="prop-label">Blade Color</label>
                    <input
                      type="color"
                      className="prop-input"
                      style={{ height: 28, padding: 2 }}
                      value={selectedObject.bladeColor || '#E87924'}
                      onChange={(e) =>
                        updateObject(selectedObject.id, { bladeColor: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="prop-label">Body / Cage Color</label>
                    <input
                      type="color"
                      className="prop-input"
                      style={{ height: 28, padding: 2 }}
                      value={selectedObject.bodyColor || '#1E2226'}
                      onChange={(e) =>
                        updateObject(selectedObject.id, { bodyColor: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="prop-group">
              <div className="prop-group-title">Position (mm) & Rotation (deg)</div>
              {(() => {
                const lock: AxisLockState = {
                  x: Boolean(selectedObject.axisLock?.x),
                  y: Boolean(selectedObject.axisLock?.y),
                  z: Boolean(selectedObject.axisLock?.z),
                };
                const allowedAxes = [
                  !lock.x ? 'X' : null,
                  !lock.y ? 'Y' : null,
                  !lock.z ? 'Z' : null,
                ].filter(Boolean);

                const toggleAxis = (axis: keyof AxisLockState) => {
                  updateObject(selectedObject.id, {
                    axisLock: { ...lock, [axis]: !lock[axis] },
                  });
                };

                return (
                  <>
                    <div className="prop-grid-3 prop-row">
                      <NumericField
                        label="X"
                        value={selectedObject.positionMm.x}
                        min={-5000}
                        disabled={selectedObject.locked || lock.x}
                        onChange={(x) =>
                          updateObject(selectedObject.id, {
                            positionMm: { ...selectedObject.positionMm, x },
                          })
                        }
                      />
                      <NumericField
                        label="Y (Elev)"
                        value={selectedObject.positionMm.y}
                        min={0}
                        disabled={selectedObject.locked || lock.y}
                        onChange={(y) =>
                          updateObject(selectedObject.id, {
                            positionMm: { ...selectedObject.positionMm, y },
                          })
                        }
                      />
                      <NumericField
                        label="Z"
                        value={selectedObject.positionMm.z}
                        min={-5000}
                        disabled={selectedObject.locked || lock.z}
                        onChange={(z) =>
                          updateObject(selectedObject.id, {
                            positionMm: { ...selectedObject.positionMm, z },
                          })
                        }
                      />
                    </div>

                    {/* Axis Lock Controls */}
                    <div className="axis-lock-section prop-row">
                      <div className="axis-lock-header">
                        <span className="prop-label" style={{ marginBottom: 0 }}>
                          Axis Lock
                        </span>
                        <span className="axis-lock-allowed">
                          {allowedAxes.length > 0
                            ? `Allowed: ${allowedAxes.join(', ')}`
                            : 'Allowed: None (Locked)'}
                        </span>
                      </div>

                      <div className="prop-grid-3" style={{ marginBottom: 6 }}>
                        <button
                          type="button"
                          className={`axis-lock-btn axis-x ${lock.x ? 'locked' : ''}`}
                          disabled={selectedObject.locked}
                          title={lock.x ? 'Unlock X axis' : 'Lock X axis'}
                          onClick={() => toggleAxis('x')}
                        >
                          {lock.x ? <Lock size={11} /> : <Unlock size={11} />}
                          <span>Lock X</span>
                        </button>
                        <button
                          type="button"
                          className={`axis-lock-btn axis-y ${lock.y ? 'locked' : ''}`}
                          disabled={selectedObject.locked}
                          title={lock.y ? 'Unlock Y axis' : 'Lock Y axis'}
                          onClick={() => toggleAxis('y')}
                        >
                          {lock.y ? <Lock size={11} /> : <Unlock size={11} />}
                          <span>Lock Y</span>
                        </button>
                        <button
                          type="button"
                          className={`axis-lock-btn axis-z ${lock.z ? 'locked' : ''}`}
                          disabled={selectedObject.locked}
                          title={lock.z ? 'Unlock Z axis' : 'Lock Z axis'}
                          onClick={() => toggleAxis('z')}
                        >
                          {lock.z ? <Lock size={11} /> : <Unlock size={11} />}
                          <span>Lock Z</span>
                        </button>
                      </div>

                      <div className="prop-grid-2">
                        <button
                          type="button"
                          className="axis-quick-btn"
                          disabled={selectedObject.locked}
                          onClick={() =>
                            updateObject(selectedObject.id, {
                              axisLock: { x: false, y: true, z: false },
                            })
                          }
                        >
                          Lock to Floor (XZ)
                        </button>
                        <button
                          type="button"
                          className="axis-quick-btn"
                          disabled={selectedObject.locked}
                          onClick={() =>
                            updateObject(selectedObject.id, {
                              axisLock: { x: false, y: false, z: false },
                            })
                          }
                        >
                          Unlock All
                        </button>
                      </div>

                      {selectedObject.supportsSurfacePlacement && (() => {
                        const attachedHost = selectedObject.parentObjectId
                          ? layout?.objects.find((o) => o.id === selectedObject.parentObjectId) ?? null
                          : null;
                        const surfaceUnderneath = findSupportingTableSurface(
                          layout?.objects || [],
                          selectedObject.id,
                          selectedObject.positionMm.x,
                          selectedObject.positionMm.z
                        );
                        const activeHost = attachedHost || surfaceUnderneath?.host || null;
                        const overflowCheck = activeHost
                          ? checkTableFootprintOverflow(selectedObject, activeHost)
                          : null;

                        return (
                          <div
                            style={{
                              marginTop: 8,
                              paddingTop: 8,
                              borderTop: '1px solid var(--border)',
                            }}
                          >
                            <div className="axis-lock-header">
                              <span className="prop-label" style={{ marginBottom: 0 }}>
                                Surface Mounting
                              </span>
                              <span className="axis-lock-allowed">
                                {attachedHost ? `Attached: ${attachedHost.name}` : 'Detached'}
                              </span>
                            </div>

                            {overflowCheck && (
                              <div
                                style={{
                                  fontSize: 10.5,
                                  padding: '4px 6px',
                                  borderRadius: 4,
                                  marginBottom: 6,
                                  background: overflowCheck.overflows
                                    ? 'rgba(239, 68, 68, 0.12)'
                                    : 'rgba(34, 197, 94, 0.12)',
                                  border: `1px solid ${
                                    overflowCheck.overflows ? '#ef4444' : '#22c55e'
                                  }`,
                                  color: overflowCheck.overflows ? '#b91c1c' : '#15803d',
                                  fontWeight: 500,
                                }}
                              >
                                {overflowCheck.overflows
                                  ? `⚠ Exceeds ${activeHost?.name} footprint by ${overflowCheck.maxOverhangMm} mm`
                                  : `✓ Fits within ${activeHost?.name} surface`}
                              </div>
                            )}

                            <div className="prop-grid-2">
                              <button
                                type="button"
                                className="axis-quick-btn"
                                disabled={selectedObject.locked || lock.y}
                                title="Detect table underneath (X, Z) and snap base onto tabletop"
                                onClick={() => {
                                  const surface = findSupportingTableSurface(
                                    layout?.objects || [],
                                    selectedObject.id,
                                    selectedObject.positionMm.x,
                                    selectedObject.positionMm.z
                                  );
                                  updateObject(selectedObject.id, {
                                    positionMm: {
                                      ...selectedObject.positionMm,
                                      y: surface ? surface.elevationMm : 0,
                                    },
                                    parentObjectId: surface ? surface.host.id : null,
                                  });
                                }}
                              >
                                Snap to Surface
                              </button>
                              {attachedHost ? (
                                <button
                                  type="button"
                                  className="axis-quick-btn"
                                  disabled={selectedObject.locked}
                                  onClick={() =>
                                    updateObject(selectedObject.id, { parentObjectId: null })
                                  }
                                >
                                  Detach
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="axis-quick-btn"
                                  disabled={selectedObject.locked || !surfaceUnderneath}
                                  onClick={() => {
                                    if (!surfaceUnderneath) return;
                                    updateObject(selectedObject.id, {
                                      positionMm: lock.y
                                        ? selectedObject.positionMm
                                        : {
                                            ...selectedObject.positionMm,
                                            y: getHostSurfaceElevationMm(surfaceUnderneath.host),
                                          },
                                      parentObjectId: surfaceUnderneath.host.id,
                                    });
                                  }}
                                >
                                  Attach to Table
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </>
                );
              })()}
              <div className="prop-row">
                <NumericField
                  label="Yaw Rotation Y (deg)"
                  value={selectedObject.rotationDeg.y}
                  min={-360}
                  step={15}
                  disabled={selectedObject.locked}
                  onChange={(y) =>
                    updateObject(selectedObject.id, {
                      rotationDeg: { ...selectedObject.rotationDeg, y },
                    })
                  }
                />
              </div>
              <div className="prop-actions">
                <button
                  className="action-btn"
                  disabled={selectedObject.locked}
                  onClick={() => rotateObjectBy(selectedObject.id, -90)}
                >
                  <RotateCcw size={13} /> -90°
                </button>
                <button
                  className="action-btn"
                  disabled={selectedObject.locked}
                  onClick={() => rotateObjectBy(selectedObject.id, 90)}
                >
                  <RotateCw size={13} /> +90°
                </button>
              </div>
            </div>

            <div className="prop-group">
              <div className="prop-group-title">Notes, Group & Actions</div>
              <div className="prop-row">
                <label className="prop-label">
                  Group {selectedObject.groupId ? `(${selectedObject.groupId})` : '(None)'}
                </label>
                <div className="prop-grid-2">
                  <select
                    className="prop-select"
                    value=""
                    disabled={selectedObject.locked}
                    onChange={(e) => {
                      const peerId = e.target.value;
                      if (!peerId) return;
                      const peer = layout?.objects.find((o) => o.id === peerId);
                      const gid = selectedObject.groupId || peer?.groupId || `grp-${Date.now().toString(36).slice(-4)}`;
                      updateObject(selectedObject.id, { groupId: gid });
                      updateObject(peerId, { groupId: gid }, { pushHistory: false });
                    }}
                  >
                    <option value="">Group with...</option>
                    {layout?.objects
                      .filter((o) => o.id !== selectedObject.id)
                      .map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    className="axis-quick-btn"
                    disabled={selectedObject.locked || !selectedObject.groupId}
                    onClick={() => updateObject(selectedObject.id, { groupId: null })}
                  >
                    Ungroup
                  </button>
                </div>
              </div>
              <div className="prop-row">
                <textarea
                  className="prop-textarea"
                  placeholder="Measurement source, clearance notes..."
                  value={selectedObject.notes}
                  onChange={(e) => updateObject(selectedObject.id, { notes: e.target.value })}
                />
              </div>
              <div className="prop-actions">
                <button className="action-btn" onClick={() => duplicateObject(selectedObject.id)}>
                  <Copy size={13} /> Duplicate
                </button>
                <button
                  className="action-btn danger"
                  onClick={() => deleteObject(selectedObject.id)}
                >
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </div>
          </>
        )}

        {/* ZONE PROPERTIES */}
        {!selectedObject && selectedZone && (() => {
          const areaM2 = computeZoneAreaM2(selectedZone);
          const perimeterM = computeZonePerimeterM(selectedZone);
          const isPolygon = selectedZone.shapeType === 'polygon';
          const localVerts = getZoneLocalPolygonMm(selectedZone);

          return (
            <>
              {/* 1. General */}
              <div className="prop-group">
                <div className="prop-group-title">General</div>
                <div className="prop-grid-2 prop-row">
                  <div>
                    <label className="prop-label">Zone ID</label>
                    <input className="prop-input mono" value={selectedZone.id} readOnly />
                  </div>
                  <div>
                    <label className="prop-label">Zone Type</label>
                    <select
                      className="prop-select"
                      value={selectedZone.type ?? 'work'}
                      onChange={(e) =>
                        updateZone(selectedZone.id, { type: e.target.value as ZoneType })
                      }
                    >
                      {(Object.entries(ZONE_TYPE_LABELS) as [ZoneType, string][]).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="prop-row">
                  <label className="prop-label">Zone Name</label>
                  <input
                    className="prop-input"
                    value={selectedZone.name}
                    onChange={(e) => updateZone(selectedZone.id, { name: e.target.value })}
                  />
                </div>
                <div className="prop-row">
                  <label className="prop-label">Description</label>
                  <textarea
                    className="prop-textarea"
                    placeholder="Chức năng khu vực..."
                    value={selectedZone.description ?? ''}
                    onChange={(e) => updateZone(selectedZone.id, { description: e.target.value })}
                  />
                </div>
                <div className="prop-row">
                  <label className="prop-label">Notes</label>
                  <textarea
                    className="prop-textarea"
                    placeholder="Ghi chú thêm..."
                    value={selectedZone.notes}
                    onChange={(e) => updateZone(selectedZone.id, { notes: e.target.value })}
                  />
                </div>
              </div>

              {/* 2. Geometry */}
              <div className="prop-group">
                <div className="prop-group-title">Geometry ({isPolygon ? 'Polygon' : 'Rectangle'})</div>
                <div className="prop-grid-2 prop-row">
                  <NumericField
                    label="Center X (mm)"
                    value={selectedZone.positionMm.x}
                    step={100}
                    disabled={selectedZone.locked}
                    onChange={(x) =>
                      updateZone(selectedZone.id, { positionMm: { ...selectedZone.positionMm, x } })
                    }
                  />
                  <NumericField
                    label="Center Z (mm)"
                    value={selectedZone.positionMm.z}
                    step={100}
                    disabled={selectedZone.locked}
                    onChange={(z) =>
                      updateZone(selectedZone.id, { positionMm: { ...selectedZone.positionMm, z } })
                    }
                  />
                </div>
                <div className="prop-grid-3 prop-row">
                  <NumericField
                    label={isPolygon ? 'BBox W' : 'Width (X)'}
                    value={selectedZone.dimensionsMm.width}
                    min={300}
                    step={100}
                    disabled={selectedZone.locked || isPolygon}
                    onChange={(width) =>
                      updateZone(selectedZone.id, {
                        dimensionsMm: { ...selectedZone.dimensionsMm, width },
                      })
                    }
                  />
                  <NumericField
                    label={isPolygon ? 'BBox D' : 'Depth (Z)'}
                    value={selectedZone.dimensionsMm.depth}
                    min={300}
                    step={100}
                    disabled={selectedZone.locked || isPolygon}
                    onChange={(depth) =>
                      updateZone(selectedZone.id, {
                        dimensionsMm: { ...selectedZone.dimensionsMm, depth },
                      })
                    }
                  />
                  <NumericField
                    label="Rot Y (deg)"
                    value={selectedZone.rotationDeg ?? 0}
                    min={-360}
                    step={15}
                    disabled={selectedZone.locked}
                    onChange={(rotationDeg) =>
                      updateZone(selectedZone.id, {
                        rotationDeg: ((rotationDeg % 360) + 360) % 360,
                      })
                    }
                  />
                </div>
                <div className="prop-grid-2 prop-row">
                  <div style={{ background: '#f8fafc', padding: '5px 8px', borderRadius: 4, border: '1px solid #e2e8f0' }}>
                    <div className="prop-label" style={{ marginBottom: 1 }}>Area</div>
                    <div className="mono" style={{ fontWeight: 700, fontSize: 12 }}>
                      {areaM2.toFixed(2)} m²
                    </div>
                  </div>
                  <div style={{ background: '#f8fafc', padding: '5px 8px', borderRadius: 4, border: '1px solid #e2e8f0' }}>
                    <div className="prop-label" style={{ marginBottom: 1 }}>Perimeter</div>
                    <div className="mono" style={{ fontWeight: 700, fontSize: 12 }}>
                      {perimeterM.toFixed(2)} m
                    </div>
                  </div>
                </div>

                {/* Polygon Vertices Editor */}
                <div style={{ marginTop: 6 }}>
                  <div className="dim-label-row" style={{ marginBottom: 4 }}>
                    <span className="prop-label" style={{ marginBottom: 0 }}>
                      Polygon Vertices ({localVerts.length})
                    </span>
                    {isPolygon && !selectedZone.locked && (
                      <button
                        type="button"
                        className="axis-quick-btn"
                        style={{ padding: '1px 6px', fontSize: 10 }}
                        onClick={() => {
                          const last = localVerts[localVerts.length - 1];
                          const first = localVerts[0];
                          const mid = {
                            x: Math.round((last.x + first.x) / 2),
                            z: Math.round((last.z + first.z) / 2),
                          };
                          updateZone(selectedZone.id, { verticesMm: [...localVerts, mid] });
                        }}
                      >
                        + Vertex
                      </button>
                    )}
                  </div>
                  {isPolygon && (
                    <div style={{ maxHeight: 130, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {localVerts.map((v, idx) => (
                        <div key={idx} style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                          <span className="mono" style={{ fontSize: 10, width: 22, color: '#64748b' }}>
                            V{idx + 1}
                          </span>
                          <input
                            type="number"
                            className="prop-input mono"
                            value={Math.round(v.x)}
                            step={50}
                            disabled={selectedZone.locked}
                            onChange={(e) => {
                              const nx = Number(e.target.value);
                              if (Number.isNaN(nx)) return;
                              const next = localVerts.map((p, i) => (i === idx ? { ...p, x: nx } : p));
                              if (!isPolygonSelfIntersecting(next)) {
                                updateZone(selectedZone.id, { verticesMm: next });
                              }
                            }}
                          />
                          <input
                            type="number"
                            className="prop-input mono"
                            value={Math.round(v.z)}
                            step={50}
                            disabled={selectedZone.locked}
                            onChange={(e) => {
                              const nz = Number(e.target.value);
                              if (Number.isNaN(nz)) return;
                              const next = localVerts.map((p, i) => (i === idx ? { ...p, z: nz } : p));
                              if (!isPolygonSelfIntersecting(next)) {
                                updateZone(selectedZone.id, { verticesMm: next });
                              }
                            }}
                          />
                          {localVerts.length > 3 && !selectedZone.locked && (
                            <button
                              type="button"
                              className="icon-btn danger"
                              title="Remove vertex"
                              onClick={() => {
                                const next = localVerts.filter((_, i) => i !== idx);
                                if (!isPolygonSelfIntersecting(next)) {
                                  updateZone(selectedZone.id, { verticesMm: next });
                                }
                              }}
                            >
                              <Trash2 size={11} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* 3. Appearance */}
              <div className="prop-group">
                <div className="prop-group-title">Appearance</div>
                <div className="prop-grid-2 prop-row">
                  <div>
                    <label className="prop-label">Zone Color</label>
                    <input
                      type="color"
                      className="prop-input"
                      style={{ height: 28, padding: 2 }}
                      value={selectedZone.color}
                      onChange={(e) => updateZone(selectedZone.id, { color: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="prop-label">
                      Fill Opacity ({Math.round(selectedZone.opacity * 100)}%)
                    </label>
                    <input
                      type="range"
                      min={0.05}
                      max={0.75}
                      step={0.05}
                      value={selectedZone.opacity}
                      onChange={(e) =>
                        updateZone(selectedZone.id, { opacity: Number(e.target.value) }, false)
                      }
                      style={{ width: '100%', marginTop: 6 }}
                    />
                  </div>
                </div>
                <div className="prop-grid-3 prop-row">
                  <div>
                    <label className="prop-label">Boundary</label>
                    <input
                      type="color"
                      className="prop-input"
                      style={{ height: 28, padding: 2 }}
                      value={selectedZone.boundaryColor || selectedZone.color}
                      onChange={(e) =>
                        updateZone(selectedZone.id, { boundaryColor: e.target.value })
                      }
                    />
                  </div>
                  <NumericField
                    label="Width (px)"
                    value={selectedZone.boundaryWidth ?? 2}
                    min={1}
                    step={0.5}
                    onChange={(boundaryWidth) => updateZone(selectedZone.id, { boundaryWidth })}
                  />
                  <div>
                    <label className="prop-label">Style</label>
                    <select
                      className="prop-select"
                      value={selectedZone.boundaryStyle ?? 'dashed'}
                      onChange={(e) =>
                        updateZone(selectedZone.id, {
                          boundaryStyle: e.target.value as ZoneBoundaryStyle,
                        })
                      }
                    >
                      <option value="dashed">Dashed</option>
                      <option value="solid">Solid</option>
                    </select>
                  </div>
                </div>
                <div className="prop-grid-2">
                  <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11 }}>
                    <input
                      type="checkbox"
                      checked={selectedZone.showFill ?? true}
                      onChange={(e) => updateZone(selectedZone.id, { showFill: e.target.checked })}
                    />
                    <span>Show Fill</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11 }}>
                    <input
                      type="checkbox"
                      checked={selectedZone.showBoundary ?? true}
                      onChange={(e) =>
                        updateZone(selectedZone.id, { showBoundary: e.target.checked })
                      }
                    />
                    <span>Show Boundary</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11 }}>
                    <input
                      type="checkbox"
                      checked={selectedZone.showLabel ?? true}
                      onChange={(e) => updateZone(selectedZone.id, { showLabel: e.target.checked })}
                    />
                    <span>Show Label</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11 }}>
                    <input
                      type="checkbox"
                      checked={selectedZone.showDescription ?? true}
                      onChange={(e) =>
                        updateZone(selectedZone.id, { showDescription: e.target.checked })
                      }
                    />
                    <span>Show Description</span>
                  </label>
                </div>
              </div>

              {/* 4. Annotation */}
              <div className="prop-group">
                <div className="prop-group-title">Annotation</div>
                <div className="prop-grid-2 prop-row">
                  <div>
                    <label className="prop-label">Label Style</label>
                    <select
                      className="prop-select"
                      value={selectedZone.annotationStyle ?? 'floating'}
                      onChange={(e) =>
                        updateZone(selectedZone.id, {
                          annotationStyle: e.target.value as ZoneAnnotationStyle,
                        })
                      }
                    >
                      <option value="floating">Floating Label</option>
                      <option value="floor">Floor Label</option>
                      <option value="callout">Callout Note</option>
                    </select>
                  </div>
                  <NumericField
                    label="Label Height (mm)"
                    value={selectedZone.annotationHeightMm ?? 1200}
                    min={0}
                    step={100}
                    onChange={(annotationHeightMm) =>
                      updateZone(selectedZone.id, { annotationHeightMm })
                    }
                  />
                </div>
                <div className="prop-grid-2 prop-row">
                  <NumericField
                    label="Label Offset X"
                    value={selectedZone.annotationPositionMm?.x ?? 0}
                    min={-10000}
                    step={100}
                    onChange={(x) =>
                      updateZone(selectedZone.id, {
                        annotationPositionMm: {
                          x,
                          z: selectedZone.annotationPositionMm?.z ?? 0,
                        },
                      })
                    }
                  />
                  <NumericField
                    label="Label Offset Z"
                    value={selectedZone.annotationPositionMm?.z ?? 0}
                    min={-10000}
                    step={100}
                    onChange={(z) =>
                      updateZone(selectedZone.id, {
                        annotationPositionMm: {
                          x: selectedZone.annotationPositionMm?.x ?? 0,
                          z,
                        },
                      })
                    }
                  />
                </div>
                {(selectedZone.annotationStyle ?? 'floating') === 'callout' && (
                  <div className="prop-grid-2 prop-row">
                    <NumericField
                      label="Anchor Offset X"
                      value={selectedZone.calloutAnchorMm?.x ?? 0}
                      min={-10000}
                      step={100}
                      onChange={(x) =>
                        updateZone(selectedZone.id, {
                          calloutAnchorMm: {
                            x,
                            z: selectedZone.calloutAnchorMm?.z ?? 0,
                          },
                        })
                      }
                    />
                    <NumericField
                      label="Anchor Offset Z"
                      value={selectedZone.calloutAnchorMm?.z ?? 0}
                      min={-10000}
                      step={100}
                      onChange={(z) =>
                        updateZone(selectedZone.id, {
                          calloutAnchorMm: {
                            x: selectedZone.calloutAnchorMm?.x ?? 0,
                            z,
                          },
                        })
                      }
                    />
                  </div>
                )}
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
                  <input
                    type="checkbox"
                    checked={selectedZone.pinAnnotation ?? false}
                    onChange={(e) =>
                      updateZone(selectedZone.id, { pinAnnotation: e.target.checked })
                    }
                  />
                  <span>Pin Annotation</span>
                </label>
              </div>

              {/* 5. State & Actions */}
              <div className="prop-group">
                <div className="prop-group-title">State & Actions</div>
                <div className="prop-grid-2 prop-row">
                  <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11 }}>
                    <input
                      type="checkbox"
                      checked={selectedZone.visible}
                      onChange={(e) =>
                        updateZone(selectedZone.id, { visible: e.target.checked }, false)
                      }
                    />
                    <span>Visible</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11 }}>
                    <input
                      type="checkbox"
                      checked={selectedZone.locked}
                      onChange={(e) =>
                        updateZone(selectedZone.id, { locked: e.target.checked }, false)
                      }
                    />
                    <span>Locked</span>
                  </label>
                </div>
                <div className="prop-actions">
                  <button
                    className="action-btn"
                    onClick={() => focusCameraOnZone(selectedZone.id)}
                  >
                    Focus
                  </button>
                  <button
                    className="action-btn"
                    onClick={() => duplicateZone(selectedZone.id)}
                  >
                    <Copy size={13} /> Duplicate
                  </button>
                  <button
                    className="action-btn danger"
                    onClick={() => deleteZone(selectedZone.id)}
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                </div>
              </div>
            </>
          );
        })()}

        {/* HUMAN / MEMBER PROPERTIES */}
        {!selectedObject && !selectedZone && (selectedHuman || selectedMember) && (
          <HumanPropertiesSection
            selectedHuman={selectedHuman}
            selectedMember={selectedMember}
          />
        )}

        {/* ROOM PROPERTIES */}
        {!selectedObject && !selectedZone && !selectedHuman && !selectedMember && room && (
          <>
            <div className="prop-group">
              <div className="prop-group-title">Room Envelope</div>
              <div className="prop-row">
                <label className="prop-label">Room Name</label>
                <input
                  className="prop-input"
                  value={room.name}
                  onChange={(e) => updateRoom({ name: e.target.value })}
                />
              </div>
              <div className="prop-row">
                <label className="prop-label">Verification Status</label>
                <select
                  className="prop-select"
                  value={room.verificationStatus}
                  onChange={(e) =>
                    updateRoom({ verificationStatus: e.target.value as VerificationStatus })
                  }
                >
                  <option value="measured">measured (verified)</option>
                  <option value="estimated">estimated</option>
                  <option value="unknown">unknown (placeholder)</option>
                </select>
              </div>
            </div>

            <div className="prop-group">
              <div className="prop-group-title">Interior Dimensions (mm)</div>
              <div className="prop-grid-3 prop-row">
                <NumericField
                  label="Length (X)"
                  value={room.dimensionsMm.widthX}
                  min={1000}
                  step={100}
                  onChange={(widthX) => updateRoomDimensions({ widthX })}
                />
                <NumericField
                  label="Width (Z)"
                  value={room.dimensionsMm.depthZ}
                  min={1000}
                  step={100}
                  onChange={(depthZ) => updateRoomDimensions({ depthZ })}
                />
                <NumericField
                  label="Height (Y)"
                  value={room.dimensionsMm.heightY}
                  min={1500}
                  step={100}
                  onChange={(heightY) => updateRoomDimensions({ heightY })}
                />
              </div>
              <div className="prop-grid-2">
                <NumericField
                  label="Wall Thick (mm)"
                  value={room.wallThicknessMm}
                  min={50}
                  step={10}
                  onChange={(wallThicknessMm) => updateRoom({ wallThicknessMm })}
                />
                <NumericField
                  label="Tile Grid (mm)"
                  value={room.tileGridMm?.tileSizeMm ?? room.gridSpacingMm}
                  min={100}
                  step={50}
                  onChange={(tileSizeMm) =>
                    updateRoom({
                      gridSpacingMm: tileSizeMm,
                      tileGridMm: {
                        ...(room.tileGridMm || {}),
                        tileSizeMm,
                      },
                    })
                  }
                />
              </div>
            </div>

            {room.cutouts && room.cutouts.length > 0 && (
              <div className="prop-group">
                <div className="prop-group-title">
                  Polygon Footprint & Cutouts ({room.cutouts.length})
                </div>
                {room.cutouts.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '5px 7px',
                      marginBottom: 4,
                      borderRadius: 4,
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border)',
                      fontSize: 11,
                    }}
                  >
                    <div>
                      <div style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{c.name}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>
                        X: {c.sizeXMm} × Z: {c.sizeZMm} mm ({c.corner})
                      </div>
                    </div>
                    <span className={`status-dot ${c.verificationStatus}`} title={c.verificationStatus} />
                  </div>
                ))}
                {room.dimensionVerification && (
                  <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 6, fontFamily: 'var(--font-mono)' }}>
                    X: {room.dimensionVerification.widthX} • Z: {room.dimensionVerification.depthZ} • Y: {room.dimensionVerification.heightY}
                  </div>
                )}
              </div>
            )}

            <div className="prop-group">
              <div className="prop-group-title">Notes</div>
              <textarea
                className="prop-textarea"
                value={room.notes}
                onChange={(e) => updateRoom({ notes: e.target.value })}
              />
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
