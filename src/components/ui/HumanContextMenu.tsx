import { useState } from 'react';
import {
  ChevronRight,
  Copy,
  Edit3,
  EyeOff,
  Link2,
  Lock,
  Move,
  Pause,
  Play,
  RotateCw,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useLabStore } from '../../store/useLabStore';
import { BEHAVIOR_LIST } from '../../human/behaviorRegistry';

export function HumanContextMenu({
  instanceId,
  x,
  y,
  onClose,
}: {
  instanceId: string;
  x: number;
  y: number;
  onClose: () => void;
}) {
  const layout = useLabStore((s) => s.layout);
  const members = useLabStore((s) => s.members);
  const setSelection = useLabStore((s) => s.setSelection);
  const setTransformMode = useLabStore((s) => s.setTransformMode);
  const updateHumanInstance = useLabStore((s) => s.updateHumanInstance);
  const assignHumanTarget = useLabStore((s) => s.assignHumanTarget);
  const duplicateHumanInstance = useLabStore((s) => s.duplicateHumanInstance);
  const deleteHumanInstance = useLabStore((s) => s.deleteHumanInstance);

  const [submenu, setSubmenu] = useState<'behavior' | 'target' | null>(null);

  const instance = (layout?.humanInstances ?? []).find((h) => h.instanceId === instanceId);
  if (!instance) return null;
  const member = members.find((m) => m.memberId === instance.memberId);

  return (
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 200 }}
      onClick={onClose}
      onContextMenu={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'fixed',
          left: Math.min(x, window.innerWidth - 220),
          top: Math.min(y, window.innerHeight - 320),
          width: 210,
          background: '#ffffff',
          border: '1px solid #cbd5e1',
          borderRadius: 8,
          boxShadow: '0 10px 28px rgba(15, 23, 42, 0.18)',
          padding: 5,
          fontSize: 12,
          color: '#0f172a',
        }}
      >
        <div
          style={{
            padding: '4px 8px',
            fontSize: 10.5,
            fontWeight: 700,
            color: '#64748b',
            borderBottom: '1px solid #e2e8f0',
            marginBottom: 4,
          }}
        >
          {instance.instanceId} • {member?.fullName || 'Lab Member'}
        </div>

        <button
          type="button"
          className="axis-quick-btn"
          style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 7, marginBottom: 2 }}
          onClick={() => {
            setSelection({ kind: 'human', id: instance.instanceId });
            onClose();
          }}
        >
          <Edit3 size={12} /> Edit Human Properties
        </button>

        <div className="prop-grid-2" style={{ marginBottom: 2 }}>
          <button
            type="button"
            className="axis-quick-btn"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
            onClick={() => {
              setSelection({ kind: 'human', id: instance.instanceId });
              setTransformMode('translate');
              onClose();
            }}
          >
            <Move size={11} /> Move
          </button>
          <button
            type="button"
            className="axis-quick-btn"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
            onClick={() => {
              setSelection({ kind: 'human', id: instance.instanceId });
              setTransformMode('rotate');
              onClose();
            }}
          >
            <RotateCw size={11} /> Rotate
          </button>
        </div>

        <button
          type="button"
          className="axis-quick-btn"
          style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 7, marginBottom: 2 }}
          onClick={() => {
            updateHumanInstance(instance.instanceId, { positionLocked: !instance.positionLocked });
            onClose();
          }}
        >
          {instance.positionLocked ? <Unlock size={12} /> : <Lock size={12} />}
          {instance.positionLocked ? 'Unlock Position' : 'Lock Position'}
        </button>

        <button
          type="button"
          className={`axis-quick-btn ${instance.animationEnabled ? 'preset-active' : ''}`}
          style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 7, marginBottom: 2 }}
          onClick={() => {
            updateHumanInstance(instance.instanceId, { animationEnabled: !instance.animationEnabled });
            onClose();
          }}
        >
          {instance.animationEnabled ? <Pause size={12} /> : <Play size={12} />}
          {instance.animationEnabled ? 'Stop Live Animation' : 'Play Live Animation'}
        </button>

        {/* Set Animation Submenu */}
        <div
          style={{ position: 'relative', marginBottom: 2 }}
          onMouseEnter={() => setSubmenu('behavior')}
        >
          <button
            type="button"
            className="axis-quick-btn"
            style={{
              width: '100%',
              textAlign: 'left',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
            onClick={() => setSubmenu(submenu === 'behavior' ? null : 'behavior')}
          >
            <span>Set Animation</span>
            <ChevronRight size={12} />
          </button>

          {submenu === 'behavior' && (
            <div
              style={{
                position: 'absolute',
                left: '100%',
                top: 0,
                marginLeft: 4,
                width: 225,
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: 8,
                boxShadow: '0 10px 28px rgba(15, 23, 42, 0.18)',
                padding: 4,
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
              }}
            >
              {BEHAVIOR_LIST.map((b) => (
                <button
                  key={b.behaviorId}
                  type="button"
                  className={`axis-quick-btn ${instance.behaviorId === b.behaviorId ? 'preset-active' : ''}`}
                  style={{ textAlign: 'left', fontSize: 11 }}
                  onClick={() => {
                    updateHumanInstance(instance.instanceId, {
                      behaviorId: b.behaviorId,
                      animationEnabled: true,
                    });
                    onClose();
                  }}
                >
                  {b.displayName}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Assign Target Object Submenu */}
        <div
          style={{ position: 'relative', marginBottom: 2 }}
          onMouseEnter={() => setSubmenu('target')}
        >
          <button
            type="button"
            className="axis-quick-btn"
            style={{
              width: '100%',
              textAlign: 'left',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
            onClick={() => setSubmenu(submenu === 'target' ? null : 'target')}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Link2 size={12} /> Assign Target Object
            </span>
            <ChevronRight size={12} />
          </button>

          {submenu === 'target' && (
            <div
              style={{
                position: 'absolute',
                left: '100%',
                top: 0,
                marginLeft: 4,
                width: 220,
                maxHeight: 260,
                overflowY: 'auto',
                background: '#ffffff',
                border: '1px solid #cbd5e1',
                borderRadius: 8,
                boxShadow: '0 10px 28px rgba(15, 23, 42, 0.18)',
                padding: 4,
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
              }}
            >
              <button
                type="button"
                className={`axis-quick-btn ${!instance.targetObjectId ? 'preset-active' : ''}`}
                style={{ textAlign: 'left', fontSize: 11 }}
                onClick={() => {
                  assignHumanTarget(instance.instanceId, null);
                  onClose();
                }}
              >
                (None — Unlink)
              </button>
              {(layout?.objects ?? []).map((obj) => (
                <button
                  key={obj.id}
                  type="button"
                  className={`axis-quick-btn ${instance.targetObjectId === obj.id ? 'preset-active' : ''}`}
                  style={{ textAlign: 'left', fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                  onClick={() => {
                    assignHumanTarget(instance.instanceId, obj.id);
                    onClose();
                  }}
                >
                  {obj.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          className="axis-quick-btn"
          style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 7, marginBottom: 2 }}
          onClick={() => {
            duplicateHumanInstance(instance.instanceId);
            onClose();
          }}
        >
          <Copy size={12} /> Duplicate
        </button>

        <button
          type="button"
          className="axis-quick-btn"
          style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 7, marginBottom: 2 }}
          onClick={() => {
            updateHumanInstance(instance.instanceId, { visible: false });
            onClose();
          }}
        >
          <EyeOff size={12} /> Hide
        </button>

        <button
          type="button"
          className="axis-quick-btn"
          style={{ width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 7, color: '#dc2626' }}
          onClick={() => {
            deleteHumanInstance(instance.instanceId);
            onClose();
          }}
        >
          <Trash2 size={12} /> Delete
        </button>
      </div>
    </div>
  );
}
