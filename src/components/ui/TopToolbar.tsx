import { useState } from 'react';
import {
  Box,
  Compass,
  Eye,
  FilePlus2,
  Grid3X3,
  Magnet,
  MousePointer2,
  Move,
  Redo2,
  RotateCcw,
  RotateCw,
  Ruler,
  Save,
  ShieldAlert,
  Undo2,
} from 'lucide-react';
import { useLabStore } from '../../store/useLabStore';
import type { DimensionMode } from '../../types/lab';

export function TopToolbar() {
  const layout = useLabStore((s) => s.layout);
  const layoutsList = useLabStore((s) => s.layoutsList);
  const cameraMode = useLabStore((s) => s.cameraMode);
  const transformMode = useLabStore((s) => s.transformMode);
  const snapEnabled = useLabStore((s) => s.snapEnabled);
  const snapStepMm = useLabStore((s) => s.snapStepMm);
  const showGrid = useLabStore((s) => s.showGrid);
  const showWalls = useLabStore((s) => s.showWalls);
  const showZones = useLabStore((s) => s.showZones);
  const showStatusColors = useLabStore((s) => s.showStatusColors);
  const showLabels = useLabStore((s) => s.showLabels);
  const showPropertiesPanel = useLabStore((s) => s.showPropertiesPanel);
  const showSafetyCheck = useLabStore((s) => s.showSafetyCheck);
  const smartDistanceEnabled = useLabStore((s) => s.smartDistanceEnabled);
  const smartAlignmentEnabled = useLabStore((s) => s.smartAlignmentEnabled);
  const objectSnapEnabled = useLabStore((s) => s.objectSnapEnabled);
  const showDimensions = useLabStore((s) => s.showDimensions);
  const dimToolActive = useLabStore((s) => s.dimToolActive);
  const dimToolMode = useLabStore((s) => s.dimToolMode);
  const setDimToolActive = useLabStore((s) => s.setDimToolActive);
  const setDimToolMode = useLabStore((s) => s.setDimToolMode);
  const pastCount = useLabStore((s) => s.past.length);
  const futureCount = useLabStore((s) => s.future.length);

  const switchLayout = useLabStore((s) => s.switchLayout);
  const createNewLayout = useLabStore((s) => s.createNewLayout);
  const saveNow = useLabStore((s) => s.saveNow);
  const undo = useLabStore((s) => s.undo);
  const redo = useLabStore((s) => s.redo);
  const setTransformMode = useLabStore((s) => s.setTransformMode);
  const setSnapEnabled = useLabStore((s) => s.setSnapEnabled);
  const setSnapStepMm = useLabStore((s) => s.setSnapStepMm);
  const setCameraMode = useLabStore((s) => s.setCameraMode);
  const triggerCameraReset = useLabStore((s) => s.triggerCameraReset);
  const toggleViewOption = useLabStore((s) => s.toggleViewOption);

  const [showNewModal, setShowNewModal] = useState(false);
  const [showDisplayMenu, setShowDisplayMenu] = useState(false);
  const [newLayoutName, setNewLayoutName] = useState('');
  const [copyCurrent, setCopyCurrent] = useState(true);

  const handleCreateLayout = async () => {
    if (!newLayoutName.trim()) return;
    await createNewLayout(newLayoutName, copyCurrent);
    setNewLayoutName('');
    setShowNewModal(false);
  };

  return (
    <>
      <header className="top-toolbar">
        {/* Left: Brand & Layout File Controls */}
        <div className="toolbar-group">
          <div className="brand-badge">
            <span className="brand-dot" />
            <span>Lab 3D Planner</span>
          </div>

          <div className="toolbar-divider" />

          <select
            className="tb-select"
            aria-label="Active layout"
            value={layout?.layoutId || ''}
            onChange={(e) => switchLayout(e.target.value)}
          >
            {layoutsList.map((item) => (
              <option key={item.layoutId} value={item.layoutId}>
                {item.name} ({item.objectCount})
              </option>
            ))}
          </select>

          <button
            className="tb-btn"
            title="New Layout"
            onClick={() => setShowNewModal(true)}
          >
            <FilePlus2 size={14} />
            <span>New</span>
          </button>

          <button className="tb-btn primary" title="Save to JSON (Ctrl+S)" onClick={() => saveNow()}>
            <Save size={14} />
            <span>Save</span>
          </button>

          <div className="toolbar-divider" />

          <button className="tb-btn" title="Undo (Ctrl+Z)" disabled={pastCount === 0} onClick={undo}>
            <Undo2 size={14} />
          </button>
          <button className="tb-btn" title="Redo (Ctrl+Y)" disabled={futureCount === 0} onClick={redo}>
            <Redo2 size={14} />
          </button>
        </div>

        {/* Center: Transform & Snap */}
        <div className="toolbar-group">
          <button
            className={`tb-btn ${transformMode === 'select' ? 'active' : ''}`}
            title="Select Mode (Q)"
            onClick={() => setTransformMode('select')}
          >
            <MousePointer2 size={14} />
            <span>Select</span>
          </button>
          <button
            className={`tb-btn ${transformMode === 'translate' ? 'active' : ''}`}
            title="Move Mode (W)"
            onClick={() => setTransformMode('translate')}
          >
            <Move size={14} />
            <span>Move</span>
          </button>
          <button
            className={`tb-btn ${transformMode === 'rotate' ? 'active' : ''}`}
            title="Rotate Mode (E)"
            onClick={() => setTransformMode('rotate')}
          >
            <RotateCw size={14} />
            <span>Rotate</span>
          </button>

          <div className="toolbar-divider" />

          <button
            className={`tb-btn ${snapEnabled ? 'active' : ''}`}
            title="Toggle Grid Snap"
            onClick={() => setSnapEnabled(!snapEnabled)}
          >
            <Magnet size={14} />
            <span>Snap</span>
          </button>
          <select
            className="tb-select"
            aria-label="Snap step"
            value={snapStepMm}
            onChange={(e) => setSnapStepMm(Number(e.target.value))}
            disabled={!snapEnabled}
          >
            <option value={25}>25 mm</option>
            <option value={50}>50 mm</option>
            <option value={100}>100 mm</option>
            <option value={250}>250 mm</option>
            <option value={500}>500 mm</option>
            <option value={600}>600 mm</option>
          </select>

          <div className="toolbar-divider" />

          <button
            className={`tb-btn ${dimToolActive ? 'active' : ''}`}
            title="Dimension Tool (DIM)"
            onClick={() => setDimToolActive(!dimToolActive)}
          >
            <Ruler size={14} />
            <span>DIM</span>
          </button>
          {dimToolActive && (
            <select
              className="tb-select"
              aria-label="Dimension mode"
              value={dimToolMode}
              onChange={(e) => setDimToolMode(e.target.value as DimensionMode)}
            >
              <option value="linear">Linear</option>
              <option value="aligned">Aligned</option>
              <option value="object">Object</option>
              <option value="clearance">Clearance</option>
              <option value="wall">Wall</option>
            </select>
          )}
          <button
            className={`tb-btn ${smartDistanceEnabled ? 'active' : ''}`}
            title="Toggle Smart Distance"
            onClick={() => toggleViewOption('smartDistanceEnabled')}
          >
            <span>Smart Dist</span>
          </button>
          <button
            className={`tb-btn ${smartAlignmentEnabled ? 'active' : ''}`}
            title="Toggle Smart Alignment"
            onClick={() => toggleViewOption('smartAlignmentEnabled')}
          >
            <span>Align</span>
          </button>
          <button
            className={`tb-btn ${objectSnapEnabled ? 'active' : ''}`}
            title="Toggle Object Snap"
            onClick={() => toggleViewOption('objectSnapEnabled')}
          >
            <span>Obj Snap</span>
          </button>
          <button
            className={`tb-btn ${showDimensions ? 'active' : ''}`}
            title="Show/Hide Dimensions"
            onClick={() => toggleViewOption('showDimensions')}
          >
            <span>Dims</span>
          </button>
        </div>

        {/* Right: Camera, Overlays & Import/Export */}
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
          <button
            className={`tb-btn ${cameraMode === 'entrance' ? 'active' : ''}`}
            title="Center View — Interior view from center of lab"
            onClick={() => setCameraMode('entrance')}
          >
            <span>Center View</span>
          </button>
          <button className="tb-btn" title="Reset Camera" onClick={triggerCameraReset}>
            <RotateCcw size={14} />
          </button>

          <div className="toolbar-divider" />

          <button
            className={`tb-btn ${showGrid ? 'active' : ''}`}
            title="Toggle Grid"
            onClick={() => toggleViewOption('showGrid')}
          >
            <Grid3X3 size={14} />
          </button>
          <button
            className={`tb-btn ${showWalls ? 'active' : ''}`}
            title="Toggle Walls"
            onClick={() => toggleViewOption('showWalls')}
          >
            <Eye size={14} />
          </button>

          <div style={{ position: 'relative' }}>
            <button
              className={`tb-btn ${showSafetyCheck ? 'active' : ''}`}
              title="Collision & Narrow Aisle Check (< 600 mm)"
              onClick={() => toggleViewOption('showSafetyCheck')}
            >
              <ShieldAlert size={14} />
              <span>Safety</span>
            </button>

            <button
              className={`tb-btn ${showPropertiesPanel ? 'active' : ''}`}
              title="Toggle Properties Panel"
              onClick={() => toggleViewOption('showPropertiesPanel')}
            >
              <span>Properties</span>
            </button>

            <button
              className={`tb-btn ${showDisplayMenu ? 'active' : ''}`}
              title="Display Properties (Labels, Zones, Grid, Status)"
              onClick={() => setShowDisplayMenu((v) => !v)}
            >
              <span>Display ▾</span>
            </button>

            {showDisplayMenu && (
              <div
                style={{
                  position: 'fixed',
                  right: 12,
                  top: 48,
                  zIndex: 300,
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: 8,
                  padding: 10,
                  width: 195,
                  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.16)',
                  color: '#0f172a',
                  fontSize: 11.5,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 10.5, color: '#64748b' }}>
                  DISPLAY OPTIONS
                </div>
                {(
                  [
                    ['showLabels', 'Labels (Hide/View)', showLabels],
                    ['showPropertiesPanel', 'Properties Panel', showPropertiesPanel],
                    ['showSafetyCheck', 'Safety & Clearance', showSafetyCheck],
                    ['showZones', 'Workspace Zones', showZones],
                    ['showGrid', 'Floor Grid', showGrid],
                    ['showWalls', 'Room Walls', showWalls],
                    ['showStatusColors', 'Status Colors', showStatusColors],
                  ] as const
                ).map(([key, label, checked]) => (
                  <label
                    key={key}
                    style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer' }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleViewOption(key)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      {showNewModal && (
        <div className="modal-backdrop" onClick={() => setShowNewModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Create New Layout</div>
            <div className="prop-row">
              <label className="prop-label">Layout Name</label>
              <input
                className="prop-input"
                placeholder="e.g. Proposed Layout 02"
                value={newLayoutName}
                onChange={(e) => setNewLayoutName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateLayout();
                }}
                autoFocus
              />
            </div>
            <div className="prop-row" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                id="copy-current-chk"
                type="checkbox"
                checked={copyCurrent}
                onChange={(e) => setCopyCurrent(e.target.checked)}
              />
              <label htmlFor="copy-current-chk" style={{ fontSize: 12, color: '#cbd5e1' }}>
                Clone objects & zones from current layout
              </label>
            </div>
            <div className="prop-actions" style={{ marginTop: 14 }}>
              <button className="action-btn" onClick={() => setShowNewModal(false)}>
                Cancel
              </button>
              <button
                className="action-btn"
                style={{ background: '#0284c7', borderColor: '#0284c7', color: '#fff' }}
                onClick={handleCreateLayout}
              >
                Create Layout
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
