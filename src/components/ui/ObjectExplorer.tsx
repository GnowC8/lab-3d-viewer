import { useMemo, useState } from 'react';
import {
  Box,
  Copy,
  Eye,
  EyeOff,
  Home,
  Layers,
  Lock,
  Plus,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useLabStore } from '../../store/useLabStore';

export function ObjectExplorer() {
  const [activeTab, setActiveTab] = useState<'explorer' | 'library'>('explorer');
  const [search, setSearch] = useState('');

  const room = useLabStore((s) => s.room);
  const layout = useLabStore((s) => s.layout);
  const library = useLabStore((s) => s.library);
  const selection = useLabStore((s) => s.selection);

  const setSelection = useLabStore((s) => s.setSelection);
  const addObjectFromTemplate = useLabStore((s) => s.addObjectFromTemplate);
  const updateObject = useLabStore((s) => s.updateObject);
  const duplicateObject = useLabStore((s) => s.duplicateObject);
  const deleteObject = useLabStore((s) => s.deleteObject);
  const addZone = useLabStore((s) => s.addZone);
  const updateZone = useLabStore((s) => s.updateZone);
  const deleteZone = useLabStore((s) => s.deleteZone);

  const query = search.trim().toLowerCase();

  const filteredObjects = useMemo(() => {
    if (!layout) return [];
    if (!query) return layout.objects;
    return layout.objects.filter(
      (o) =>
        o.name.toLowerCase().includes(query) ||
        o.category.toLowerCase().includes(query) ||
        o.id.toLowerCase().includes(query)
    );
  }, [layout, query]);

  const filteredTemplates = useMemo(() => {
    if (!library) return [];
    if (!query) return library.templates;
    return library.templates.filter(
      (t) =>
        t.name.toLowerCase().includes(query) ||
        t.category.toLowerCase().includes(query) ||
        t.description.toLowerCase().includes(query)
    );
  }, [library, query]);

  return (
    <aside className="side-panel left">
      <div className="panel-tabs">
        <button
          className={`panel-tab ${activeTab === 'explorer' ? 'active' : ''}`}
          onClick={() => setActiveTab('explorer')}
        >
          Object Explorer
        </button>
        <button
          className={`panel-tab ${activeTab === 'library' ? 'active' : ''}`}
          onClick={() => setActiveTab('library')}
        >
          Object Library
        </button>
      </div>

      <div className="panel-scroll">
        <input
          className="search-input"
          placeholder={activeTab === 'explorer' ? 'Filter scene objects...' : 'Search templates...'}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {activeTab === 'explorer' ? (
          <>
            {/* Room Root */}
            <div className="explorer-section">
              <div className="explorer-section-head">
                <span>Space Envelope</span>
              </div>
              {room && (
                <div
                  className={`explorer-item ${selection?.kind === 'room' ? 'selected' : ''}`}
                  onClick={() => setSelection({ kind: 'room' })}
                >
                  <div className="explorer-item-main">
                    <Home size={14} color="#38bdf8" />
                    <div style={{ minWidth: 0 }}>
                      <div className="explorer-item-name">{room.name}</div>
                      <div className="explorer-item-sub">
                        {room.dimensionsMm.widthX} × {room.dimensionsMm.depthZ} × {room.dimensionsMm.heightY} mm
                      </div>
                    </div>
                  </div>
                  <span className={`status-dot ${room.verificationStatus}`} title={room.verificationStatus} />
                </div>
              )}
            </div>

            {/* Workspace Zones */}
            <div className="explorer-section">
              <div className="explorer-section-head">
                <span>Workspace Zones ({layout?.zones.length ?? 0})</span>
                <button className="icon-btn" title="Add Workspace Zone" onClick={addZone}>
                  <Plus size={14} />
                </button>
              </div>
              {layout && layout.zones.length > 0 ? (
                layout.zones.map((zone) => (
                  <div
                    key={zone.id}
                    className={`explorer-item ${selection?.kind === 'zone' && selection.id === zone.id ? 'selected' : ''}`}
                    onClick={() => setSelection({ kind: 'zone', id: zone.id })}
                  >
                    <div className="explorer-item-main">
                      <Layers size={13} color={zone.color} />
                      <div style={{ minWidth: 0 }}>
                        <div className="explorer-item-name">{zone.name}</div>
                        <div className="explorer-item-sub">
                          {zone.dimensionsMm.width} × {zone.dimensionsMm.depth} mm
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 2 }}>
                      <button
                        className="icon-btn"
                        title={zone.visible ? 'Hide zone' : 'Show zone'}
                        onClick={(e) => {
                          e.stopPropagation();
                          updateZone(zone.id, { visible: !zone.visible }, false);
                        }}
                      >
                        {zone.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                      </button>
                      <button
                        className="icon-btn danger"
                        title="Delete zone"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteZone(zone.id);
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="empty-hint">No zones yet. Click + to define a work zone.</div>
              )}
            </div>

            {/* Scene Objects */}
            <div className="explorer-section">
              <div className="explorer-section-head">
                <span>Objects ({layout?.objects.length ?? 0})</span>
                <button
                  className="icon-btn"
                  title="Open Object Library to add"
                  onClick={() => setActiveTab('library')}
                >
                  <Plus size={14} />
                </button>
              </div>
              {filteredObjects.length > 0 ? (
                filteredObjects.map((obj) => (
                  <div
                    key={obj.id}
                    className={`explorer-item ${selection?.kind === 'object' && selection.id === obj.id ? 'selected' : ''}`}
                    onClick={() => setSelection({ kind: 'object', id: obj.id })}
                  >
                    <div className="explorer-item-main">
                      <span
                        className={`status-dot ${obj.verificationStatus}`}
                        title={`Dimension status: ${obj.verificationStatus}`}
                      />
                      <Box size={13} color="#94a3b8" />
                      <div style={{ minWidth: 0 }}>
                        <div className="explorer-item-name">{obj.name}</div>
                        <div className="explorer-item-sub">
                          {obj.dimensionsMm.width}×{obj.dimensionsMm.depth}×{obj.dimensionsMm.height}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 1 }}>
                      <button
                        className="icon-btn"
                        title={obj.visible ? 'Hide' : 'Show'}
                        onClick={(e) => {
                          e.stopPropagation();
                          updateObject(obj.id, { visible: !obj.visible }, { pushHistory: false });
                        }}
                      >
                        {obj.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                      </button>
                      <button
                        className="icon-btn"
                        title={obj.locked ? 'Unlock' : 'Lock'}
                        onClick={(e) => {
                          e.stopPropagation();
                          updateObject(obj.id, { locked: !obj.locked }, { pushHistory: false });
                        }}
                      >
                        {obj.locked ? <Lock size={12} /> : <Unlock size={12} />}
                      </button>
                      <button
                        className="icon-btn"
                        title="Duplicate"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateObject(obj.id);
                        }}
                      >
                        <Copy size={12} />
                      </button>
                      <button
                        className="icon-btn danger"
                        title="Delete"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteObject(obj.id);
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="empty-hint">
                  Empty room. Switch to <strong>Object Library</strong> to add parametric objects, or provide real lab data to populate incrementally.
                </div>
              )}
            </div>
          </>
        ) : (
          <div>
            {filteredTemplates.map((tpl) => (
              <div
                key={tpl.templateId}
                className="library-card"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/lab-template-id', tpl.templateId);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
              >
                <div className="library-card-top">
                  <div className="library-card-title">{tpl.name}</div>
                  <button
                    className="tb-btn primary"
                    style={{ height: 24, padding: '0 8px' }}
                    onClick={() => addObjectFromTemplate(tpl)}
                  >
                    <Plus size={12} />
                    <span>Add</span>
                  </button>
                </div>
                <div className="library-card-dims">
                  {tpl.defaultDimensionsMm.width} × {tpl.defaultDimensionsMm.depth} × {tpl.defaultDimensionsMm.height} mm
                </div>
                <div className="library-card-desc">{tpl.description}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
