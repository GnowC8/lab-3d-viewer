import { Copy, Plus, Trash2, Unlink } from 'lucide-react';
import { useLabStore } from '../../store/useLabStore';
import { BEHAVIOR_LIST } from '../../human/behaviorRegistry';
import { getObjectInteractionAnchors } from '../../human/interactionAnchors';
import { HUMAN_ASSET_LIBRARY } from '../../modules/human/human.registry';
import type { HumanBehaviorId, HumanInstance, MemberProfile } from '../../types/lab';

export function HumanPropertiesSection({
  selectedHuman,
  selectedMember,
}: {
  selectedHuman: HumanInstance | null;
  selectedMember: MemberProfile | null;
}) {
  const layout = useLabStore((s) => s.layout);
  const updateMember = useLabStore((s) => s.updateMember);
  const addHumanFromMember = useLabStore((s) => s.addHumanFromMember);
  const updateHumanInstance = useLabStore((s) => s.updateHumanInstance);
  const assignHumanTarget = useLabStore((s) => s.assignHumanTarget);
  const duplicateHumanInstance = useLabStore((s) => s.duplicateHumanInstance);
  const deleteHumanInstance = useLabStore((s) => s.deleteHumanInstance);

  if (!selectedMember) return null;

  const dimLocked = Boolean(selectedHuman?.dimensionsLocked);
  const posLocked = Boolean(selectedHuman?.positionLocked);

  const targetObj =
    selectedHuman?.targetObjectId && layout
      ? layout.objects.find((o) => o.id === selectedHuman.targetObjectId) ?? null
      : null;
  const targetAnchors = targetObj ? getObjectInteractionAnchors(targetObj) : [];

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateMember(selectedMember.memberId, { profileAvatar: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <>
      {/* 1. Member Profile */}
      <div className="prop-group">
        <div className="prop-group-title">Member Profile ({selectedMember.memberId})</div>

        <div className="prop-row" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {selectedMember.profileAvatar ? (
            <img
              src={selectedMember.profileAvatar}
              alt={selectedMember.fullName}
              style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                objectFit: 'cover',
                border: '1px solid #cbd5e1',
              }}
            />
          ) : (
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                background: selectedMember.shirtColor,
                border: '1px solid #94a3b8',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 700,
                fontSize: 12,
                color: '#0f172a',
              }}
            >
              {selectedMember.memberId}
            </div>
          )}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label className="axis-quick-btn" style={{ textAlign: 'center', cursor: 'pointer' }}>
              Upload Avatar (Local)
              <input
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleAvatarUpload}
              />
            </label>
            {selectedMember.profileAvatar && (
              <button
                type="button"
                className="axis-quick-btn"
                onClick={() => updateMember(selectedMember.memberId, { profileAvatar: '' })}
              >
                Remove Avatar
              </button>
            )}
          </div>
        </div>

        <div className="prop-row">
          <label className="prop-label">3D Model Asset (Human Library)</label>
          <select
            className="prop-select"
            value={selectedMember.characterAsset}
            onChange={(e) => {
              const chosen = HUMAN_ASSET_LIBRARY.find((a) => a.modelPath === e.target.value);
              updateMember(selectedMember.memberId, {
                characterAsset: e.target.value,
                ...(chosen ? { height: chosen.defaultHeightMm } : {}),
              });
            }}
          >
            {HUMAN_ASSET_LIBRARY.map((asset) => (
              <option key={asset.assetId} value={asset.modelPath}>
                {asset.name}
              </option>
            ))}
          </select>
        </div>

        <div className="prop-row">
          <label className="prop-label">Họ tên</label>
          <input
            className="prop-input"
            value={selectedMember.fullName}
            onChange={(e) => updateMember(selectedMember.memberId, { fullName: e.target.value })}
          />
        </div>

        <div className="prop-grid-2 prop-row">
          <div>
            <label className="prop-label">Vai trò</label>
            <input
              className="prop-input"
              value={selectedMember.role}
              onChange={(e) => updateMember(selectedMember.memberId, { role: e.target.value })}
            />
          </div>
          <div>
            <label className="prop-label">Nhóm nghiên cứu</label>
            <input
              className="prop-input"
              value={selectedMember.researchTeam}
              onChange={(e) =>
                updateMember(selectedMember.memberId, { researchTeam: e.target.value })
              }
            />
          </div>
        </div>

        <div className="prop-grid-2 prop-row">
          <div>
            <label className="prop-label">Base Model</label>
            <select
              className="prop-select"
              value={selectedMember.characterAsset}
              onChange={(e) =>
                updateMember(selectedMember.memberId, { characterAsset: e.target.value })
              }
            >
              <option value="/assets/characters/lab_member_base.glb">Lab Member Base (GLB)</option>
            </select>
          </div>
          <div>
            <label className="prop-label">Face Texture</label>
            <select
              className="prop-select"
              value={selectedMember.faceTexture || 'default_male_01'}
              onChange={(e) =>
                updateMember(selectedMember.memberId, { faceTexture: e.target.value })
              }
            >
              <option value="default_male_01">Engineer Male 01</option>
              <option value="default_male_02">Engineer Male 02</option>
              <option value="default_female_01">Engineer Female 01</option>
            </select>
          </div>
        </div>

        <div className="prop-grid-2 prop-row">
          <div>
            <label className="prop-label">Height (mm)</label>
            <input
              type="number"
              className="prop-input mono"
              value={selectedMember.height}
              min={1200}
              max={2200}
              step={10}
              disabled={dimLocked}
              onChange={(e) => {
                const height = Number(e.target.value);
                if (!Number.isNaN(height)) updateMember(selectedMember.memberId, { height });
              }}
            />
          </div>
          <div>
            <label className="prop-label">Weight (kg)</label>
            <input
              type="number"
              className="prop-input mono"
              value={selectedMember.weight}
              min={35}
              max={150}
              step={1}
              disabled={dimLocked}
              onChange={(e) => {
                const weight = Number(e.target.value);
                if (!Number.isNaN(weight)) updateMember(selectedMember.memberId, { weight });
              }}
            />
          </div>
        </div>

        <div className="prop-grid-2 prop-row">
          <div>
            <label className="prop-label">Body Width (mm)</label>
            <input
              type="number"
              className="prop-input mono"
              value={selectedMember.bodyWidth}
              min={300}
              max={750}
              step={10}
              disabled={dimLocked}
              onChange={(e) => {
                const bodyWidth = Number(e.target.value);
                if (!Number.isNaN(bodyWidth)) updateMember(selectedMember.memberId, { bodyWidth });
              }}
            />
          </div>
          <div>
            <label className="prop-label">Body Depth (mm)</label>
            <input
              type="number"
              className="prop-input mono"
              value={selectedMember.bodyDepth}
              min={180}
              max={500}
              step={10}
              disabled={dimLocked}
              onChange={(e) => {
                const bodyDepth = Number(e.target.value);
                if (!Number.isNaN(bodyDepth)) updateMember(selectedMember.memberId, { bodyDepth });
              }}
            />
          </div>
        </div>

        <div className="prop-grid-3 prop-row">
          <div>
            <label className="prop-label">Shirt</label>
            <input
              type="color"
              className="prop-input"
              style={{ height: 28, padding: 2 }}
              value={selectedMember.shirtColor}
              onChange={(e) =>
                updateMember(selectedMember.memberId, { shirtColor: e.target.value })
              }
            />
          </div>
          <div>
            <label className="prop-label">Trousers</label>
            <input
              type="color"
              className="prop-input"
              style={{ height: 28, padding: 2 }}
              value={selectedMember.trousersColor}
              onChange={(e) =>
                updateMember(selectedMember.memberId, { trousersColor: e.target.value })
              }
            />
          </div>
          <div>
            <label className="prop-label">Shoes</label>
            <input
              type="color"
              className="prop-input"
              style={{ height: 28, padding: 2 }}
              value={selectedMember.shoeColor}
              onChange={(e) =>
                updateMember(selectedMember.memberId, { shoeColor: e.target.value })
              }
            />
          </div>
        </div>

        {!selectedHuman && (
          <div className="prop-actions">
            <button
              className="action-btn"
              onClick={() => addHumanFromMember(selectedMember.memberId)}
            >
              <Plus size={13} /> Place Human in Lab
            </button>
          </div>
        )}
      </div>

      {/* 2. Human Instance Controls */}
      {selectedHuman && (
        <>
          <div className="prop-group">
            <div className="prop-group-title">
              Human Instance ({selectedHuman.instanceId})
            </div>

            <div className="prop-row">
              <label className="prop-label">Behavior / Animation</label>
              <select
                className="prop-select"
                value={selectedHuman.behaviorId}
                onChange={(e) =>
                  updateHumanInstance(selectedHuman.instanceId, {
                    behaviorId: e.target.value as HumanBehaviorId,
                  })
                }
              >
                {BEHAVIOR_LIST.map((b) => (
                  <option key={b.behaviorId} value={b.behaviorId}>
                    {b.displayName}
                  </option>
                ))}
              </select>
            </div>

            <div className="prop-row">
              <div className="dim-label-row" style={{ marginBottom: 4 }}>
                <label className="prop-label" style={{ marginBottom: 0 }}>
                  Target Object
                </label>
                {selectedHuman.targetObjectId && (
                  <button
                    type="button"
                    className="axis-quick-btn"
                    style={{ padding: '1px 6px', fontSize: 10, display: 'flex', alignItems: 'center', gap: 3 }}
                    onClick={() => assignHumanTarget(selectedHuman.instanceId, null)}
                  >
                    <Unlink size={10} /> Unlink
                  </button>
                )}
              </div>
              <select
                className="prop-select"
                value={selectedHuman.targetObjectId || ''}
                onChange={(e) =>
                  assignHumanTarget(selectedHuman.instanceId, e.target.value || null)
                }
              >
                <option value="">(None — Free Position)</option>
                {(layout?.objects ?? []).map((obj) => (
                  <option key={obj.id} value={obj.id}>
                    {obj.name}
                  </option>
                ))}
              </select>
            </div>

            {targetObj && targetAnchors.length > 0 && (
              <div className="prop-row">
                <label className="prop-label">Interaction Anchor</label>
                <select
                  className="prop-select"
                  value={selectedHuman.interactionAnchorId || targetAnchors[0].anchorId}
                  onChange={(e) =>
                    assignHumanTarget(selectedHuman.instanceId, targetObj.id, e.target.value)
                  }
                >
                  {targetAnchors.map((a) => (
                    <option key={a.anchorId} value={a.anchorId}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="prop-grid-2 prop-row">
              <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11 }}>
                <input
                  type="checkbox"
                  checked={selectedHuman.animationEnabled}
                  onChange={(e) =>
                    updateHumanInstance(selectedHuman.instanceId, {
                      animationEnabled: e.target.checked,
                    })
                  }
                />
                <span>Enable Animation</span>
              </label>
              <div>
                <label className="prop-label">
                  Speed ({selectedHuman.animationSpeed.toFixed(1)}x)
                </label>
                <input
                  type="range"
                  min={0.2}
                  max={2.0}
                  step={0.1}
                  value={selectedHuman.animationSpeed}
                  onChange={(e) =>
                    updateHumanInstance(
                      selectedHuman.instanceId,
                      { animationSpeed: Number(e.target.value) },
                      false
                    )
                  }
                  style={{ width: '100%' }}
                />
              </div>
            </div>
          </div>

          <div className="prop-group">
            <div className="prop-group-title">Position (mm), Locks & Actions</div>
            <div className="prop-grid-3 prop-row">
              <div>
                <label className="prop-label">Pos X</label>
                <input
                  type="number"
                  className="prop-input mono"
                  value={Math.round(selectedHuman.position.x)}
                  step={50}
                  disabled={posLocked}
                  onChange={(e) => {
                    const x = Number(e.target.value);
                    if (!Number.isNaN(x))
                      updateHumanInstance(selectedHuman.instanceId, {
                        position: { ...selectedHuman.position, x },
                      });
                  }}
                />
              </div>
              <div>
                <label className="prop-label">Pos Z</label>
                <input
                  type="number"
                  className="prop-input mono"
                  value={Math.round(selectedHuman.position.z)}
                  step={50}
                  disabled={posLocked}
                  onChange={(e) => {
                    const z = Number(e.target.value);
                    if (!Number.isNaN(z))
                      updateHumanInstance(selectedHuman.instanceId, {
                        position: { ...selectedHuman.position, z },
                      });
                  }}
                />
              </div>
              <div>
                <label className="prop-label">Rot Y (deg)</label>
                <input
                  type="number"
                  className="prop-input mono"
                  value={Math.round(selectedHuman.rotation.y)}
                  step={15}
                  disabled={posLocked}
                  onChange={(e) => {
                    const y = Number(e.target.value);
                    if (!Number.isNaN(y))
                      updateHumanInstance(selectedHuman.instanceId, {
                        rotation: { ...selectedHuman.rotation, y: ((y % 360) + 360) % 360 },
                      });
                  }}
                />
              </div>
            </div>

            <div className="prop-grid-3 prop-row">
              <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11 }}>
                <input
                  type="checkbox"
                  checked={selectedHuman.visible}
                  onChange={(e) =>
                    updateHumanInstance(selectedHuman.instanceId, { visible: e.target.checked }, false)
                  }
                />
                <span>Visible</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11 }}>
                <input
                  type="checkbox"
                  checked={selectedHuman.positionLocked}
                  onChange={(e) =>
                    updateHumanInstance(
                      selectedHuman.instanceId,
                      { positionLocked: e.target.checked },
                      false
                    )
                  }
                />
                <span>Lock Pos</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11 }}>
                <input
                  type="checkbox"
                  checked={selectedHuman.dimensionsLocked}
                  onChange={(e) =>
                    updateHumanInstance(
                      selectedHuman.instanceId,
                      { dimensionsLocked: e.target.checked },
                      false
                    )
                  }
                />
                <span>Lock Dim</span>
              </label>
            </div>

            <div className="prop-actions">
              <button
                className="action-btn"
                onClick={() => duplicateHumanInstance(selectedHuman.instanceId)}
              >
                <Copy size={13} /> Duplicate
              </button>
              <button
                className="action-btn danger"
                onClick={() => deleteHumanInstance(selectedHuman.instanceId)}
              >
                <Trash2 size={13} /> Delete
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
