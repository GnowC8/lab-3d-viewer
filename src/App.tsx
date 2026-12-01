import { useEffect } from 'react';
import { useLabStore } from './store/useLabStore';
import { TopToolbar } from './components/ui/TopToolbar';
import { ObjectExplorer } from './components/ui/ObjectExplorer';
import { PropertiesPanel } from './components/ui/PropertiesPanel';
import { StatusBar } from './components/ui/StatusBar';
import { Viewport3D } from './components/scene/Viewport3D';

export function App() {
  const initialize = useLabStore((s) => s.initialize);
  const reloadFromDisk = useLabStore((s) => s.reloadFromDisk);
  const setSyncStatus = useLabStore((s) => s.setSyncStatus);
  const loading = useLabStore((s) => s.loading);
  const error = useLabStore((s) => s.error);
  const showPropertiesPanel = useLabStore((s) => s.showPropertiesPanel);

  // Initial load
  useEffect(() => {
    initialize();
  }, [initialize]);

  // Live JSON file sync via Server-Sent Events
  useEffect(() => {
    const evtSource = new EventSource('/api/events');

    evtSource.addEventListener('connected', () => {
      setSyncStatus('synced', 'Live Sync connected');
    });

    evtSource.addEventListener('data-changed', (ev: MessageEvent) => {
      try {
        const payload = JSON.parse(ev.data) as {
          scope?: 'room' | 'library' | 'inventory' | 'layout';
          layoutId?: string;
        };
        reloadFromDisk(payload.scope || 'all', payload.layoutId);
      } catch {
        reloadFromDisk('all');
      }
    });

    evtSource.onerror = () => {
      setSyncStatus('connecting', 'Reconnecting live sync...');
    };

    return () => {
      evtSource.close();
    };
  }, [reloadFromDisk, setSyncStatus]);

  // Global keyboard shortcuts (when not typing in inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      const state = useLabStore.getState();

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        state.saveNow();
        return;
      }

      if (isEditingText) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) state.redo();
        else state.undo();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        state.redo();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        if (state.selection?.kind === 'object') {
          e.preventDefault();
          state.duplicateObject(state.selection.id);
        }
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (state.selection?.kind === 'object') {
          e.preventDefault();
          state.deleteObject(state.selection.id);
        } else if (state.selection?.kind === 'zone') {
          e.preventDefault();
          state.deleteZone(state.selection.id);
        }
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'q') state.setTransformMode('select');
      else if (key === 'w') state.setTransformMode('translate');
      else if (key === 'e') state.setTransformMode('rotate');
      else if (key === 'r' && state.selection?.kind === 'object') {
        state.rotateObjectBy(state.selection.id, 90);
      } else if (
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !state.inspectedObjectId &&
        state.layout &&
        (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      ) {
        const step = e.shiftKey ? 10 : state.snapEnabled ? state.snapStepMm : 50;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dz = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;

        const sel = state.selection;
        if (sel?.kind === 'object') {
          const obj = state.layout.objects.find((o) => o.id === sel.id);
          if (obj) {
            e.preventDefault();
            state.updateObject(
              obj.id,
              {
                positionMm: {
                  x: obj.positionMm.x + dx,
                  y: obj.positionMm.y,
                  z: obj.positionMm.z + dz,
                },
              },
              { pushHistory: !e.repeat }
            );
          }
        } else if (sel?.kind === 'zone') {
          const zone = state.layout.zones.find((z) => z.id === sel.id);
          if (zone) {
            e.preventDefault();
            state.updateZone(
              zone.id,
              {
                positionMm: {
                  x: zone.positionMm.x + dx,
                  z: zone.positionMm.z + dz,
                },
              },
              !e.repeat
            );
          }
        } else if (sel?.kind === 'human') {
          const human = (state.layout.humanInstances ?? []).find((h) => h.instanceId === sel.id);
          if (human && !human.positionLocked) {
            e.preventDefault();
            state.updateHumanInstance(
              human.instanceId,
              {
                position: {
                  x: human.position.x + dx,
                  y: human.position.y,
                  z: human.position.z + dz,
                },
              },
              !e.repeat
            );
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (error) {
    return (
      <div
        style={{
          display: 'grid',
          placeItems: 'center',
          height: '100vh',
          background: '#0b111b',
          color: '#f87171',
          padding: 24,
          textAlign: 'center',
        }}
      >
        <div>
          <h2 style={{ marginBottom: 8 }}>Cannot connect to Local Data API</h2>
          <p style={{ color: '#94a3b8', marginBottom: 14 }}>{error}</p>
          <button className="tb-btn primary" onClick={() => initialize()}>
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <TopToolbar />
      <main
        className="workspace-grid"
        style={{
          gridTemplateColumns: showPropertiesPanel
            ? '248px minmax(0, 1fr) 280px'
            : '248px minmax(0, 1fr)',
        }}
      >
        <ObjectExplorer />
        {loading ? (
          <div className="viewport-container" style={{ display: 'grid', placeItems: 'center', color: '#94a3b8' }}>
            Initializing Lab 3D Layout Planner...
          </div>
        ) : (
          <Viewport3D />
        )}
        {showPropertiesPanel && <PropertiesPanel />}
      </main>
      <StatusBar />
    </div>
  );
}

export default App;
