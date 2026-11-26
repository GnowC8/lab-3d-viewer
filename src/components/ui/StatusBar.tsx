import { useLabStore } from '../../store/useLabStore';

export function StatusBar() {
  const room = useLabStore((s) => s.room);
  const layout = useLabStore((s) => s.layout);
  const selection = useLabStore((s) => s.selection);
  const syncStatus = useLabStore((s) => s.syncStatus);
  const lastSyncMessage = useLabStore((s) => s.lastSyncMessage);

  const selectedLabel = (() => {
    if (!selection || selection.kind === 'room') return 'Room Envelope';
    if (selection.kind === 'object') {
      const obj = layout?.objects.find((o) => o.id === selection.id);
      return obj ? `Object: ${obj.name} [${obj.verificationStatus}]` : 'None';
    }
    if (selection.kind === 'zone') {
      const zone = layout?.zones.find((z) => z.id === selection.id);
      return zone ? `Zone: ${zone.name}` : 'None';
    }
    return 'None';
  })();

  return (
    <footer className="status-bar">
      <div className="status-group">
        <span>Layout: {layout?.layoutId ?? '—'}</span>
        {room && (
          <span>
            Room: {room.dimensionsMm.widthX}×{room.dimensionsMm.depthZ}×{room.dimensionsMm.heightY} mm ({room.verificationStatus})
          </span>
        )}
        <span>Objects: {layout?.objects.length ?? 0}</span>
        <span>Zones: {layout?.zones.length ?? 0}</span>
      </div>

      <div className="status-group">
        <span>Selected: {selectedLabel}</span>
        <span className="sync-badge" title={lastSyncMessage}>
          <span className={`sync-dot ${syncStatus}`} />
          <span>Live Sync: {lastSyncMessage}</span>
        </span>
      </div>
    </footer>
  );
}
