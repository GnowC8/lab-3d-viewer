import { useRef, useState } from 'react';
import {
  Box,
  Compass,
  Download,
  Eye,
  FilePlus2,
  Grid3X3,
  Layers,
  Magnet,
  MousePointer2,
  Move,
  Redo2,
  RotateCcw,
  RotateCw,
  Ruler,
  Save,
  Tag,
  Undo2,
  Upload,
} from 'lucide-react';
import { useLabStore } from '../../store/useLabStore';
import { exportStandaloneViewerHtml } from '../../services/api';
import type { CameraMode, DimensionMode, ViewerExportConfig, ZoneViewMode } from '../../types/lab';

export function TopToolbar() {
  const room = useLabStore((s) => s.room);
  const layout = useLabStore((s) => s.layout);
  const layoutsList = useLabStore((s) => s.layoutsList);
  const cameraMode = useLabStore((s) => s.cameraMode);
  const transformMode = useLabStore((s) => s.transformMode);
  const snapEnabled = useLabStore((s) => s.snapEnabled);
  const snapStepMm = useLabStore((s) => s.snapStepMm);
  const showGrid = useLabStore((s) => s.showGrid);
  const showWalls = useLabStore((s) => s.showWalls);
  const showZones = useLabStore((s) => s.showZones);
  const editorMode = useLabStore((s) => s.editorMode);
  const zoneCreationTool = useLabStore((s) => s.zoneCreationTool);
  const zoneVisibility = useLabStore((s) => s.zoneVisibility);
  const showStatusColors = useLabStore((s) => s.showStatusColors);
  const showLabels = useLabStore((s) => s.showLabels);
  const liveMode = useLabStore((s) => s.liveMode);
  const smartDistanceEnabled = useLabStore((s) => s.smartDistanceEnabled);
  const smartAlignmentEnabled = useLabStore((s) => s.smartAlignmentEnabled);
  const objectSnapEnabled = useLabStore((s) => s.objectSnapEnabled);
  const showDimensions = useLabStore((s) => s.showDimensions);
  const dimToolActive = useLabStore((s) => s.dimToolActive);
  const dimToolMode = useLabStore((s) => s.dimToolMode);
  const setDimToolActive = useLabStore((s) => s.setDimToolActive);
  const setDimToolMode = useLabStore((s) => s.setDimToolMode);
  const setEditorMode = useLabStore((s) => s.setEditorMode);
  const setZoneCreationTool = useLabStore((s) => s.setZoneCreationTool);
  const setZoneViewMode = useLabStore((s) => s.setZoneViewMode);
  const toggleZoneVisibilityFlag = useLabStore((s) => s.toggleZoneVisibilityFlag);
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
  const exportBundleJson = useLabStore((s) => s.exportBundleJson);
  const importBundleJson = useLabStore((s) => s.importBundleJson);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [showExportHtmlModal, setShowExportHtmlModal] = useState(false);
  const [exportingHtml, setExportingHtml] = useState(false);
  const [viewerConfig, setViewerConfig] = useState<ViewerExportConfig>({
    projectTitle: 'Mechatronics Lab — 3D Layout',
    layoutVersion: '1.0',
    exportDate: new Date().toISOString().slice(0, 10),
    defaultCameraView: 'perspective',
    defaultZoneVisibility: 'overview',
    defaultAnnotationVisibility: true,
    enableMeasurement: true,
    includeObjectInfo: true,
    includeZoneDescription: true,
  });
  const [showZoneMenu, setShowZoneMenu] = useState(false);
  const [newLayoutName, setNewLayoutName] = useState('');
  const [copyCurrent, setCopyCurrent] = useState(true);

  const handleExport = () => {
    const json = exportBundleJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${layout?.layoutId || 'lab_layout'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importBundleJson(text);
    } catch (err) {
      alert(`Import failed: ${String(err)}`);
    } finally {
      e.target.value = '';
    }
  };

  const handleCreateLayout = async () => {
    if (!newLayoutName.trim()) return;
    await createNewLayout(newLayoutName, copyCurrent);
    setNewLayoutName('');
    setShowNewModal(false);
  };

  const handleExportHtmlViewer = async () => {
    if (!room || !layout) return;
    setExportingHtml(true);
    try {
      const html = await exportStandaloneViewerHtml({
        room,
        layout,
        config: viewerConfig,
      });
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'lab_layout_viewer.html';
      a.click();
      URL.revokeObjectURL(url);
      setShowExportHtmlModal(false);
    } catch (err) {
      alert(`Export HTML Viewer failed: ${String(err)}`);
    } finally {
      setExportingHtml(false);
    }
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
            title="Interior View Facing Entrance Wall (-X)"
            onClick={() => setCameraMode('entrance')}
          >
            <span>Door</span>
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
              className={`tb-btn ${showZones && zoneVisibility.viewMode !== 'clean' ? 'active' : ''}`}
              title="Zone View Modes & Tools"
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
                  width: 220,
                  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.16)',
                  color: '#0f172a',
                  fontSize: 11.5,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 10.5, color: '#64748b', marginBottom: 6 }}>
                  EDITING MODE
                </div>
                <div className="prop-grid-2" style={{ marginBottom: 8 }}>
                  <button
                    type="button"
                    className={`axis-quick-btn ${editorMode === 'object' ? 'preset-active' : ''}`}
                    onClick={() => setEditorMode('object')}
                  >
                    Object Mode
                  </button>
                  <button
                    type="button"
                    className={`axis-quick-btn ${editorMode === 'zone' ? 'preset-active' : ''}`}
                    onClick={() => setEditorMode('zone')}
                  >
                    Zone Mode
                  </button>
                </div>

                <div style={{ fontWeight: 700, fontSize: 10.5, color: '#64748b', marginBottom: 6 }}>
                  CREATE ZONE (TOP VIEW)
                </div>
                <div className="prop-grid-2" style={{ marginBottom: 8 }}>
                  <button
                    type="button"
                    className={`axis-quick-btn ${zoneCreationTool === 'rectangle' ? 'preset-active' : ''}`}
                    onClick={() => {
                      setZoneCreationTool(zoneCreationTool === 'rectangle' ? 'none' : 'rectangle');
                      setShowZoneMenu(false);
                    }}
                  >
                    + Rectangle
                  </button>
                  <button
                    type="button"
                    className={`axis-quick-btn ${zoneCreationTool === 'polygon' ? 'preset-active' : ''}`}
                    onClick={() => {
                      setZoneCreationTool(zoneCreationTool === 'polygon' ? 'none' : 'polygon');
                      setShowZoneMenu(false);
                    }}
                  >
                    + Polygon
                  </button>
                </div>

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
                  INDEPENDENT OVERLAYS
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
                    <label
                      key={flag}
                      style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}
                    >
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
            className={`tb-btn ${showStatusColors ? 'active' : ''}`}
            title="Color by Verification Status"
            onClick={() => toggleViewOption('showStatusColors')}
          >
            <Tag size={14} />
          </button>
          <button
            className={`tb-btn ${showLabels ? 'active' : ''}`}
            title="Show/Hide 3D Labels (names, dimensions, cutouts)"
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

          <div className="toolbar-divider" />

          <button className="tb-btn" title="Import JSON" onClick={() => fileInputRef.current?.click()}>
            <Upload size={14} />
            <span>Import</span>
          </button>
          <button className="tb-btn" title="Export JSON" onClick={handleExport}>
            <Download size={14} />
            <span>Export</span>
          </button>
          <button
            className="tb-btn"
            title="Export Standalone HTML 3D Viewer"
            onClick={() => {
              setViewerConfig((prev) => ({
                ...prev,
                projectTitle: layout?.name ? `${room?.name || 'Lab'} — ${layout.name}` : prev.projectTitle,
                exportDate: new Date().toISOString().slice(0, 10),
              }));
              setShowExportHtmlModal(true);
            }}
          >
            <Download size={14} />
            <span>Export HTML</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={handleImportFile}
          />
        </div>
      </header>

      {showExportHtmlModal && (
        <div className="modal-backdrop" onClick={() => setShowExportHtmlModal(false)}>
          <div className="modal-card" style={{ width: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">Export Standalone 3D HTML Viewer</div>
            <div className="prop-row">
              <label className="prop-label">Project Title</label>
              <input
                className="prop-input"
                value={viewerConfig.projectTitle}
                onChange={(e) => setViewerConfig({ ...viewerConfig, projectTitle: e.target.value })}
              />
            </div>
            <div className="prop-grid-2 prop-row">
              <div>
                <label className="prop-label">Layout Version</label>
                <input
                  className="prop-input mono"
                  value={viewerConfig.layoutVersion}
                  onChange={(e) => setViewerConfig({ ...viewerConfig, layoutVersion: e.target.value })}
                />
              </div>
              <div>
                <label className="prop-label">Export Date</label>
                <input
                  type="date"
                  className="prop-input mono"
                  value={viewerConfig.exportDate}
                  onChange={(e) => setViewerConfig({ ...viewerConfig, exportDate: e.target.value })}
                />
              </div>
            </div>
            <div className="prop-grid-2 prop-row">
              <div>
                <label className="prop-label">Default Camera View</label>
                <select
                  className="prop-select"
                  value={viewerConfig.defaultCameraView}
                  onChange={(e) =>
                    setViewerConfig({ ...viewerConfig, defaultCameraView: e.target.value as CameraMode })
                  }
                >
                  <option value="perspective">Perspective 3D</option>
                  <option value="top">Top Plan View</option>
                </select>
              </div>
              <div>
                <label className="prop-label">Default Zone Visibility</label>
                <select
                  className="prop-select"
                  value={viewerConfig.defaultZoneVisibility}
                  onChange={(e) =>
                    setViewerConfig({ ...viewerConfig, defaultZoneVisibility: e.target.value as ZoneViewMode })
                  }
                >
                  <option value="overview">Zone Overview</option>
                  <option value="detail">Zone Detail</option>
                  <option value="clean">Clean View</option>
                  <option value="selected">Selected Zone</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                <input
                  type="checkbox"
                  checked={viewerConfig.defaultAnnotationVisibility}
                  onChange={(e) =>
                    setViewerConfig({ ...viewerConfig, defaultAnnotationVisibility: e.target.checked })
                  }
                />
                <span>Default Annotation Visibility (Labels)</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                <input
                  type="checkbox"
                  checked={viewerConfig.enableMeasurement}
                  onChange={(e) =>
                    setViewerConfig({ ...viewerConfig, enableMeasurement: e.target.checked })
                  }
                />
                <span>Enable Measurement (DIM Tool)</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                <input
                  type="checkbox"
                  checked={viewerConfig.includeObjectInfo}
                  onChange={(e) =>
                    setViewerConfig({ ...viewerConfig, includeObjectInfo: e.target.checked })
                  }
                />
                <span>Include Object Information Popup</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                <input
                  type="checkbox"
                  checked={viewerConfig.includeZoneDescription}
                  onChange={(e) =>
                    setViewerConfig({ ...viewerConfig, includeZoneDescription: e.target.checked })
                  }
                />
                <span>Include Zone Description</span>
              </label>
            </div>
            <div className="prop-actions" style={{ marginTop: 14 }}>
              <button className="action-btn" onClick={() => setShowExportHtmlModal(false)}>
                Cancel
              </button>
              <button
                className="action-btn"
                disabled={exportingHtml}
                style={{ background: '#0284c7', borderColor: '#0284c7', color: '#fff' }}
                onClick={handleExportHtmlViewer}
              >
                {exportingHtml ? 'Exporting...' : 'Download lab_layout_viewer.html'}
              </button>
            </div>
          </div>
        </div>
      )}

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
