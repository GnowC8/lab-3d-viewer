import { useMemo, useState } from 'react';
import {
  Box,
  Copy,
  Crosshair,
  Eye,
  EyeOff,
  Home,
  Layers,
  Lock,
  MoreVertical,
  Pentagon,
  Plus,
  Square,
  Trash2,
  Unlock,
  UserPlus,
  Users,
} from 'lucide-react';
import { useLabStore } from '../../store/useLabStore';
import { computeZoneAreaM2, getZoneTypeLabel } from '../../utils/zoneGeometry';

export function ObjectExplorer() {
  const [activeTab, setActiveTab] = useState<'explorer' | 'zones' | 'members' | 'library'>('explorer');
  const [search, setSearch] = useState('');
  const [openMenuZoneId, setOpenMenuZoneId] = useState<string | null>(null);

  const room = useLabStore((s) => s.room);
  const layout = useLabStore((s) => s.layout);
  const library = useLabStore((s) => s.library);
  const members = useLabStore((s) => s.members);
  const selection = useLabStore((s) => s.selection);
  const zoneCreationTool = useLabStore((s) => s.zoneCreationTool);

  const setSelection = useLabStore((s) => s.setSelection);
  const setEditorMode = useLabStore((s) => s.setEditorMode);
  const setZoneCreationTool = useLabStore((s) => s.setZoneCreationTool);
  const focusCameraOnZone = useLabStore((s) => s.focusCameraOnZone);
  const addObjectFromTemplate = useLabStore((s) => s.addObjectFromTemplate);
  const updateObject = useLabStore((s) => s.updateObject);
  const duplicateObject = useLabStore((s) => s.duplicateObject);
  const deleteObject = useLabStore((s) => s.deleteObject);
  const addZone = useLabStore((s) => s.addZone);
  const duplicateZone = useLabStore((s) => s.duplicateZone);
  const updateZone = useLabStore((s) => s.updateZone);
  const deleteZone = useLabStore((s) => s.deleteZone);
  const addMember = useLabStore((s) => s.addMember);
  const duplicateMember = useLabStore((s) => s.duplicateMember);
  const deleteMember = useLabStore((s) => s.deleteMember);
  const addHumanFromMember = useLabStore((s) => s.addHumanFromMember);
  const updateHumanInstance = useLabStore((s) => s.updateHumanInstance);
  const deleteHumanInstance = useLabStore((s) => s.deleteHumanInstance);

  const query = search.trim().toLowerCase();

  const filteredZones = useMemo(() => {
    if (!layout) return [];
    if (!query) return layout.zones;
    return layout.zones.filter(
      (z) =>
        z.id.toLowerCase().includes(query) ||
        z.name.toLowerCase().includes(query) ||
        (z.type ?? '').toLowerCase().includes(query)
    );
  }, [layout, query]);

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
          onClick={() => {
            setActiveTab('explorer');
            setEditorMode('object');
          }}
        >
          Objects
        </button>
        <button
          className={`panel-tab ${activeTab === 'zones' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('zones');
            setEditorMode('zone');
          }}
        >
          Zones ({layout?.zones.length ?? 0})
        </button>
        <button
          className={`panel-tab ${activeTab === 'members' ? 'active' : ''}`}
          onClick={() => {
            setActiveTab('members');
            setEditorMode('object');
          }}
        >
          Members ({members.length})
        </button>
        <button
          className={`panel-tab ${activeTab === 'library' ? 'active' : ''}`}
          onClick={() => setActiveTab('library')}
        >
          Library
        </button>
      </div>

      <div className="panel-scroll">
        <input
          className="search-input"
          placeholder={
            activeTab === 'explorer'
              ? 'Filter scene objects...'
              : activeTab === 'zones'
              ? 'Filter zones by ID or name...'
              : activeTab === 'members'
              ? 'Filter members or humans...'
              : 'Search templates...'
          }
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {activeTab === 'members' ? (
          <>
            <div className="explorer-section">
              <div className="explorer-section-head">
                <span>Member Library ({members.length})</span>
                <button className="icon-btn" title="Add Member" onClick={() => addMember()}>
                  <UserPlus size={14} />
                </button>
              </div>
              {members
                .filter(
                  (m) =>
                    !query ||
                    m.fullName.toLowerCase().includes(query) ||
                    m.role.toLowerCase().includes(query) ||
                    m.memberId.toLowerCase().includes(query)
                )
                .map((m) => (
                  <div
                    key={m.memberId}
                    className={`explorer-item ${
                      selection?.kind === 'member' && selection.id === m.memberId ? 'selected' : ''
                    }`}
                    onClick={() => setSelection({ kind: 'member', id: m.memberId })}
                  >
                    <div className="explorer-item-main">
                      {m.profileAvatar ? (
                        <img
                          src={m.profileAvatar}
                          alt={m.fullName}
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: '50%',
                            objectFit: 'cover',
                            flexShrink: 0,
                          }}
                        />
                      ) : (
                        <span
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: '50%',
                            background: m.shirtColor,
                            border: '1px solid #94a3b8',
                            display: 'grid',
                            placeItems: 'center',
                            fontSize: 9.5,
                            fontWeight: 700,
                            color: '#0f172a',
                            flexShrink: 0,
                          }}
                        >
                          {m.memberId.replace('M_', 'M')}
                        </span>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div className="explorer-item-name">{m.fullName}</div>
                        <div className="explorer-item-sub">
                          {m.role} • {m.height} mm
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 2 }}>
                      <button
                        className="icon-btn"
                        title="Place Human in Lab"
                        onClick={(e) => {
                          e.stopPropagation();
                          addHumanFromMember(m.memberId);
                        }}
                      >
                        <Plus size={12} />
                      </button>
                      <button
                        className="icon-btn"
                        title="Duplicate Member"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateMember(m.memberId);
                        }}
                      >
                        <Copy size={12} />
                      </button>
                      <button
                        className="icon-btn danger"
                        title="Delete Member"
                        onClick={(e) => {
                          e.stopPropagation();
                          const res = deleteMember(m.memberId);
                          if (!res.ok && res.error) alert(res.error);
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
            </div>

            <div className="explorer-section">
              <div className="explorer-section-head">
                <span>Human Instances ({(layout?.humanInstances ?? []).length})</span>
              </div>
              {(layout?.humanInstances ?? []).length > 0 ? (
                (layout?.humanInstances ?? []).map((inst) => {
                  const m = members.find((mm) => mm.memberId === inst.memberId);
                  return (
                    <div
                      key={inst.instanceId}
                      className={`explorer-item ${
                        selection?.kind === 'human' && selection.id === inst.instanceId ? 'selected' : ''
                      }`}
                      onClick={() => setSelection({ kind: 'human', id: inst.instanceId })}
                    >
                      <div className="explorer-item-main">
                        <Users size={13} color="#0284c7" />
                        <div style={{ minWidth: 0 }}>
                          <div className="explorer-item-name">
                            {inst.instanceId} • {m?.fullName || inst.memberId}
                          </div>
                          <div className="explorer-item-sub">
                            {inst.behaviorId}
                            {inst.targetObjectId ? ` → ${inst.targetObjectId}` : ''}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 2 }}>
                        <button
                          className="icon-btn"
                          title={inst.visible ? 'Hide' : 'Show'}
                          onClick={(e) => {
                            e.stopPropagation();
                            updateHumanInstance(inst.instanceId, { visible: !inst.visible }, false);
                          }}
                        >
                          {inst.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                        </button>
                        <button
                          className="icon-btn"
                          title={inst.positionLocked ? 'Unlock position' : 'Lock position'}
                          onClick={(e) => {
                            e.stopPropagation();
                            updateHumanInstance(inst.instanceId, { positionLocked: !inst.positionLocked }, false);
                          }}
                        >
                          {inst.positionLocked ? <Lock size={12} color="#f59e0b" /> : <Unlock size={12} />}
                        </button>
                        <button
                          className="icon-btn danger"
                          title="Delete Instance"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteHumanInstance(inst.instanceId);
                          }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="empty-hint">Click + next to a Member above to place a Human in the lab.</div>
              )}
            </div>
          </>
        ) : activeTab === 'zones' ? (
          <div className="explorer-section">
            <div className="explorer-section-head">
              <span>Zone Manager ({filteredZones.length})</span>
              <button className="icon-btn" title="Quick Add Zone" onClick={addZone}>
                <Plus size={14} />
              </button>
            </div>

            <div className="prop-grid-2" style={{ marginBottom: 8 }}>
              <button
                type="button"
                className={`axis-quick-btn ${zoneCreationTool === 'rectangle' ? 'preset-active' : ''}`}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                onClick={() =>
                  setZoneCreationTool(zoneCreationTool === 'rectangle' ? 'none' : 'rectangle')
                }
              >
                <Square size={12} />
                <span>Rectangle</span>
              </button>
              <button
                type="button"
                className={`axis-quick-btn ${zoneCreationTool === 'polygon' ? 'preset-active' : ''}`}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}
                onClick={() =>
                  setZoneCreationTool(zoneCreationTool === 'polygon' ? 'none' : 'polygon')
                }
              >
                <Pentagon size={12} />
                <span>Polygon</span>
              </button>
            </div>

            {filteredZones.length > 0 ? (
              filteredZones.map((zone) => {
                const areaM2 = computeZoneAreaM2(zone);
                const isSelected = selection?.kind === 'zone' && selection.id === zone.id;
                const menuOpen = openMenuZoneId === zone.id;
                return (
                  <div
                    key={zone.id}
                    className={`explorer-item ${isSelected ? 'selected' : ''}`}
                    style={{ position: 'relative' }}
                    onClick={() => {
                      setEditorMode('zone');
                      setSelection({ kind: 'zone', id: zone.id });
                      setOpenMenuZoneId(null);
                    }}
                  >
                    <div className="explorer-item-main">
                      <span
                        style={{
                          width: 11,
                          height: 11,
                          borderRadius: 3,
                          background: zone.color,
                          border: '1px solid rgba(15,23,42,0.2)',
                          flexShrink: 0,
                        }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div className="explorer-item-name">
                          <span style={{ fontFamily: 'monospace', fontSize: 10.5, marginRight: 5 }}>
                            {zone.id}
                          </span>
                          {zone.name}
                        </div>
                        <div className="explorer-item-sub">
                          {areaM2.toFixed(2)} m² • {zone.shapeType === 'polygon' ? 'Polygon' : 'Rect'} •{' '}
                          {getZoneTypeLabel(zone.type).split(' ')[0]}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 2, alignItems: 'center' }}>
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
                        className="icon-btn"
                        title={zone.locked ? 'Unlock zone' : 'Lock zone'}
                        onClick={(e) => {
                          e.stopPropagation();
                          updateZone(zone.id, { locked: !zone.locked }, false);
                        }}
                      >
                        {zone.locked ? <Lock size={12} color="#f59e0b" /> : <Unlock size={12} />}
                      </button>
                      <button
                        className="icon-btn"
                        title="Zone actions"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuZoneId(menuOpen ? null : zone.id);
                        }}
                      >
                        <MoreVertical size={12} />
                      </button>
                    </div>

                    {menuOpen && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          position: 'absolute',
                          right: 6,
                          top: '100%',
                          zIndex: 50,
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: 6,
                          boxShadow: '0 6px 16px rgba(15, 23, 42, 0.14)',
                          padding: 4,
                          minWidth: 145,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 2,
                        }}
                      >
                        <button
                          type="button"
                          className="axis-quick-btn"
                          style={{ textAlign: 'left', display: 'flex', alignItems: 'center', gap: 6 }}
                          onClick={() => {
                            focusCameraOnZone(zone.id);
                            setOpenMenuZoneId(null);
                          }}
                        >
                          <Crosshair size={12} /> Focus Camera
                        </button>
                        <button
                          type="button"
                          className="axis-quick-btn"
                          style={{ textAlign: 'left', display: 'flex', alignItems: 'center', gap: 6 }}
                          onClick={() => {
                            duplicateZone(zone.id);
                            setOpenMenuZoneId(null);
                          }}
                        >
                          <Copy size={12} /> Duplicate Zone
                        </button>
                        <button
                          type="button"
                          className="axis-quick-btn"
                          style={{ textAlign: 'left', display: 'flex', alignItems: 'center', gap: 6 }}
                          onClick={() => {
                            updateZone(zone.id, { visible: !zone.visible }, false);
                            setOpenMenuZoneId(null);
                          }}
                        >
                          {zone.visible ? <EyeOff size={12} /> : <Eye size={12} />}
                          {zone.visible ? 'Hide Zone' : 'Show Zone'}
                        </button>
                        <button
                          type="button"
                          className="axis-quick-btn"
                          style={{ textAlign: 'left', display: 'flex', alignItems: 'center', gap: 6 }}
                          onClick={() => {
                            updateZone(zone.id, { locked: !zone.locked }, false);
                            setOpenMenuZoneId(null);
                          }}
                        >
                          {zone.locked ? <Unlock size={12} /> : <Lock size={12} />}
                          {zone.locked ? 'Unlock Zone' : 'Lock Zone'}
                        </button>
                        <button
                          type="button"
                          className="axis-quick-btn"
                          style={{
                            textAlign: 'left',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            color: '#dc2626',
                          }}
                          onClick={() => {
                            deleteZone(zone.id);
                            setOpenMenuZoneId(null);
                          }}
                        >
                          <Trash2 size={12} /> Delete Zone
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="empty-hint">
                No zones yet. Use Rectangle, Polygon, or + to create a functional zone.
              </div>
            )}
          </div>
        ) : activeTab === 'explorer' ? (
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
