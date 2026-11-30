import { useState } from 'react';
import {
  Box,
  Compass,
  Layers,
  Maximize2,
  Minimize2,
  RotateCcw,
  Ruler,
  X,
} from 'lucide-react';
import { useLabStore } from '../store/useLabStore';
import { Viewport3D } from '../components/scene/Viewport3D';
import type { DimensionMode } from '../types/lab';
import { computeZoneAreaM2, computeZonePerimeterM, getZoneTypeLabel } from '../utils/zoneGeometry';

export function ViewerApp() {
  const room = useLabStore((s) => s.room);
  const layout = useLabStore((s) => s.layout);
  const selection = useLabStore((s) => s.selection);
  const setSelection = useLabStore((s) => s.setSelection);
  const viewerConfig = useLabStore((s) => s.viewerConfig);

  const cameraMode = useLabStore((s) => s.cameraMode);
  const setCameraMode = useLabStore((s) => s.setCameraMode);
  const triggerCameraReset = useLabStore((s) => s.triggerCameraReset);

  const showLabels = useLabStore((s) => s.showLabels);
  const showZones = useLabStore((s) => s.showZones);
  const liveMode = useLabStore((s) => s.liveMode);
  const toggleViewOption = useLabStore((s) => s.toggleViewOption);

  const dimToolActive = useLabStore((s) => s.dimToolActive);
  const dimToolMode = useLabStore((s) => s.dimToolMode);
  const setDimToolActive = useLabStore((s) => s.setDimToolActive);
  const setDimToolMode = useLabStore((s) => s.setDimToolMode);
  const clearDimensions = useLabStore((s) => s.clearDimensions);

  const zoneVisibility = useLabStore((s) => s.zoneVisibility);
  const setZoneViewMode = useLabStore((s) => s.setZoneViewMode);
  const toggleZoneVisibilityFlag = useLabStore((s) => s.toggleZoneVisibilityFlag);

  const [showZoneMenu, setShowZoneMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const selectedObject =
    selection?.kind === 'object' ? layout?.objects.find((o) => o.id === selection.id) ?? null : null;
  const selectedZone =
    selection?.kind === 'zone' ? layout?.zones.find((z) => z.id === selection.id) ?? null : null;

  const enableMeasurement = viewerConfig?.enableMeasurement !== false;
  const includeObjectInfo = viewerConfig?.includeObjectInfo !== false;
  const includeZoneDescription = viewerConfig?.includeZoneDescription !== false;

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore fullscreen denial in restricted contexts
    }
  };

  if (!room || !layout) {
    return (
      <div className="app-shell" style={{ display: 'grid', placeItems: 'center', color: '#64748b' }}>
        Loading 3D Layout Viewer...
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="top-toolbar" style={{ justifyContent: 'space-between' }}>
        {/* Left: Project Title & Version */}
        <div className="toolbar-group">
          <div className="brand-badge">
            <span className="brand-dot" />
            <span>{viewerConfig?.projectTitle || layout.name || 'Lab 3D Viewer'}</span>
          </div>
          {viewerConfig?.layoutVersion && (
            <span style={{ fontSize: 11, color: '#64748b', fontFamily: 'monospace' }}>
              v{viewerConfig.layoutVersion}
            </span>
          )}
          {viewerConfig?.exportDate && (
            <span style={{ fontSize: 11, color: '#94a3b8' }}>• {viewerConfig.exportDate}</span>
          )}
        </div>

        {/* Right: Minimalist Viewer Controls */}
        <div className="toolbar-group">
          <button
            className={`tb-btn ${cameraMode === 'perspective' ? 'active' : ''}`}
            title="Perspective 3D View"
            onClick={() => setCameraMode('perspective')}
          >
            <Box size={14} />
            <span>3D</span>
          </button>
          <button
            className={`tb-btn ${cameraMode === 'top' ? 'active' : ''}`}
            title="Top Plan View"
            onClick={() => setCameraMode('top')}
          >
            <Compass size={14} />
            <span>Top</span>
          </button>
          <button className="tb-btn" title="Reset View" onClick={triggerCameraReset}>
            <RotateCcw size={14} />
            <span>Reset View</span>
          </button>

          {enableMeasurement && (
            <>
              <div className="toolbar-divider" />
              <button
                className={`tb-btn ${dimToolActive ? 'active' : ''}`}
                title="Measure Distance (DIM)"
                onClick={() => setDimToolActive(!dimToolActive)}
              >
                <Ruler size={14} />
                <span>DIM</span>
              </button>
              {dimToolActive && (
                <>
                  <select
                    className="tb-select"
                    aria-label="Measurement mode"
                    value={dimToolMode}
                    onChange={(e) => setDimToolMode(e.target.value as DimensionMode)}
                  >
                    <option value="linear">Linear</option>
                    <option value="aligned">Aligned</option>
                    <option value="object">Object</option>
                    <option value="wall">Wall</option>
                  </select>
                  <button
                    className="tb-btn"
                    title="Clear Measurements"
                    onClick={() => clearDimensions(false)}
                  >
                    Clear
                  </button>
                </>
              )}
            </>
          )}

          <div className="toolbar-divider" />

          <div style={{ position: 'relative' }}>
            <button
              className={`tb-btn ${showZones && zoneVisibility.viewMode !== 'clean' ? 'active' : ''}`}
              title="Zone Visibility & Legend"
              onClick={() => setShowZoneMenu((v) => !v)}
            >
              <Layers size={14} />
              <span>Zones</span>
            </button>

            {showZoneMenu && (
              <div
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 'calc(100% + 6px)',
                  zIndex: 100,
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: 8,
                  padding: 10,
                  width: 210,
                  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.16)',
                  color: '#0f172a',
                  fontSize: 11.5,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 10.5, color: '#64748b', marginBottom: 6 }}>
                  ZONE VIEW MODE
                </div>
                <div className="prop-grid-2" style={{ marginBottom: 8 }}>
                  {(
                    [
                      ['clean', 'Clean View'],
                      ['overview', 'Zone Overview'],
                      ['detail', 'Zone Detail'],
                      ['selected', 'Selected Zone'],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      className={`axis-quick-btn ${zoneVisibility.viewMode === mode ? 'preset-active' : ''}`}
                      onClick={() => setZoneViewMode(mode)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div style={{ fontWeight: 700, fontSize: 10.5, color: '#64748b', marginBottom: 4 }}>
                  OVERLAYS
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {(
                    [
                      ['showFill', 'Zone Fill'],
                      ['showBoundary', 'Zone Boundary'],
                      ['showName', 'Zone Name'],
                      ['showDescription', 'Zone Description'],
                      ['showLegend', 'Zone Legend'],
                    ] as const
                  ).map(([flag, label]) => (
                    <label key={flag} style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={zoneVisibility[flag]}
                        onChange={() => toggleZoneVisibilityFlag(flag)}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            className={`tb-btn ${showLabels ? 'active' : ''}`}
            title="Show/Hide Object Names & Dimensions"
            onClick={() => toggleViewOption('showLabels')}
          >
            <span>Labels</span>
          </button>
          <button
            className={`tb-btn ${liveMode ? 'active' : ''}`}
            title="Toggle Live Demo (Running CNC, TV Monitor, Laptops & Researchers)"
            onClick={() => toggleViewOption('liveMode')}
          >
            <span>Live</span>
          </button>

          <button className="tb-btn" title="Fullscreen" onClick={toggleFullscreen}>
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            <span>Fullscreen</span>
          </button>
        </div>
      </header>

      <main style={{ flex: 1, position: 'relative', minHeight: 0, display: 'flex' }}>
        <Viewport3D />

        {/* Closeable Read-Only Info Card for Selected Object or Zone */}
        {((selectedObject && includeObjectInfo) || selectedZone) && (
          <div
            style={{
              position: 'absolute',
              left: 14,
              top: 52,
              zIndex: 30,
              width: 280,
              maxHeight: 'calc(100% - 100px)',
              overflowY: 'auto',
              background: 'rgba(255, 255, 255, 0.96)',
              border: '1px solid #cbd5e1',
              borderRadius: 8,
              boxShadow: '0 8px 24px rgba(15, 23, 42, 0.14)',
              padding: 12,
              color: '#0f172a',
              fontSize: 12,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontWeight: 700, fontSize: 12.5 }}>
                {selectedObject ? 'Object Information' : 'Zone Information'}
              </span>
              <button
                type="button"
                className="icon-btn"
                title="Close"
                onClick={() => setSelection({ kind: 'room' })}
              >
                <X size={14} />
              </button>
            </div>

            {selectedObject && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div>
                  <div style={{ fontSize: 10.5, color: '#64748b' }}>Name</div>
                  <div style={{ fontWeight: 600 }}>{selectedObject.name}</div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <div>
                    <div style={{ fontSize: 10.5, color: '#64748b' }}>ID</div>
                    <div className="mono" style={{ fontSize: 11 }}>{selectedObject.id}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10.5, color: '#64748b' }}>Category</div>
                    <div style={{ textTransform: 'capitalize' }}>{selectedObject.category}</div>
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 10.5, color: '#64748b' }}>Dimensions (W × D × H)</div>
                  <div className="mono" style={{ fontWeight: 600 }}>
                    {selectedObject.dimensionsMm.width} × {selectedObject.dimensionsMm.depth} ×{' '}
                    {selectedObject.dimensionsMm.height} mm
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 10.5, color: '#64748b' }}>Position (X, Y, Z) / Rot Y</div>
                  <div className="mono" style={{ fontSize: 11 }}>
                    ({Math.round(selectedObject.positionMm.x)}, {Math.round(selectedObject.positionMm.y)},{' '}
                    {Math.round(selectedObject.positionMm.z)}) mm • {Math.round(selectedObject.rotationDeg.y)}°
                  </div>
                </div>
                {selectedObject.notes && (
                  <div>
                    <div style={{ fontSize: 10.5, color: '#64748b' }}>Notes</div>
                    <div style={{ fontSize: 11.5, color: '#334155', whiteSpace: 'pre-wrap' }}>
                      {selectedObject.notes}
                    </div>
                  </div>
                )}
              </div>
            )}

            {selectedZone && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 3,
                      background: selectedZone.color,
                      flexShrink: 0,
                    }}
                  />
                  <span className="mono" style={{ fontWeight: 700 }}>{selectedZone.id}</span>
                  <span style={{ fontWeight: 600 }}>{selectedZone.name}</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <div>
                    <div style={{ fontSize: 10.5, color: '#64748b' }}>Type</div>
                    <div>{getZoneTypeLabel(selectedZone.type)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10.5, color: '#64748b' }}>Area / Perimeter</div>
                    <div className="mono" style={{ fontWeight: 600 }}>
                      {computeZoneAreaM2(selectedZone).toFixed(2)} m² /{' '}
                      {computeZonePerimeterM(selectedZone).toFixed(2)} m
                    </div>
                  </div>
                </div>
                {includeZoneDescription && selectedZone.description && (
                  <div>
                    <div style={{ fontSize: 10.5, color: '#64748b' }}>Description</div>
                    <div style={{ fontSize: 11.5, color: '#334155', whiteSpace: 'pre-wrap' }}>
                      {selectedZone.description}
                    </div>
                  </div>
                )}
                {selectedZone.notes && (
                  <div>
                    <div style={{ fontSize: 10.5, color: '#64748b' }}>Notes</div>
                    <div style={{ fontSize: 11.5, color: '#334155', whiteSpace: 'pre-wrap' }}>
                      {selectedZone.notes}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
