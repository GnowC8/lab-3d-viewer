import express from 'express';
import cors from 'cors';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import chokidar from 'chokidar';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const LAYOUTS_DIR = path.join(DATA_DIR, 'layouts');

const PORT = Number(process.env.API_PORT || 3001);

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/assets', express.static(path.join(ROOT_DIR, 'assets')));

// Track recent API writes so chokidar does not echo our own writes back as external changes.
const selfWrites = new Map<string, { timestamp: number; clientId?: string }>();
const SELF_WRITE_WINDOW_MS = 1200;

// Connected SSE clients
interface SseClient {
  id: string;
  res: express.Response;
}
const sseClients = new Set<SseClient>();

function sanitizeLayoutId(rawId: string): string {
  const cleaned = rawId.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  if (!cleaned) {
    throw new Error('Invalid layoutId');
  }
  return cleaned;
}

async function readJsonFile<T>(filePath: string): Promise<T> {
  const raw = await fs.readFile(filePath, 'utf-8');
  return JSON.parse(raw) as T;
}

async function writeJsonAtomic(filePath: string, data: unknown, clientId?: string): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const normalized = path.resolve(filePath);
  selfWrites.set(normalized, { timestamp: Date.now(), clientId });
  const tempPath = `${filePath}.${Date.now()}.tmp`;
  const serialized = JSON.stringify(data, null, 2) + '\n';
  await fs.writeFile(tempPath, serialized, 'utf-8');
  await fs.rename(tempPath, filePath);
}

function broadcastEvent(eventName: string, payload: Record<string, unknown>): void {
  const message = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    try {
      client.res.write(message);
    } catch {
      sseClients.delete(client);
    }
  }
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', dataDir: DATA_DIR, timestamp: new Date().toISOString() });
});

// Server-Sent Events endpoint for live JSON updates
app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const client: SseClient = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    res,
  };
  sseClients.add(client);

  res.write(`event: connected\ndata: ${JSON.stringify({ clientId: client.id, timestamp: new Date().toISOString() })}\n\n`);

  const keepAlive = setInterval(() => {
    try {
      res.write(': keepalive\n\n');
    } catch {
      clearInterval(keepAlive);
      sseClients.delete(client);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    sseClients.delete(client);
  });
});

// Room endpoints
app.get('/api/room', async (_req, res) => {
  try {
    const data = await readJsonFile(path.join(DATA_DIR, 'room.json'));
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read room.json', details: String(err) });
  }
});

app.put('/api/room', async (req, res) => {
  try {
    const clientId = req.header('x-client-id') || undefined;
    const payload = { ...req.body, updatedAt: new Date().toISOString() };
    await writeJsonAtomic(path.join(DATA_DIR, 'room.json'), payload, clientId);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save room.json', details: String(err) });
  }
});

// Object library endpoints
app.get('/api/library', async (_req, res) => {
  try {
    const data = await readJsonFile(path.join(DATA_DIR, 'object_library.json'));
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read object_library.json', details: String(err) });
  }
});

app.put('/api/library', async (req, res) => {
  try {
    const clientId = req.header('x-client-id') || undefined;
    const payload = { ...req.body, updatedAt: new Date().toISOString() };
    await writeJsonAtomic(path.join(DATA_DIR, 'object_library.json'), payload, clientId);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save object_library.json', details: String(err) });
  }
});

// Inventory endpoints
app.get('/api/inventory', async (_req, res) => {
  try {
    const data = await readJsonFile(path.join(DATA_DIR, 'inventory.json'));
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read inventory.json', details: String(err) });
  }
});

app.put('/api/inventory', async (req, res) => {
  try {
    const clientId = req.header('x-client-id') || undefined;
    const payload = { ...req.body, updatedAt: new Date().toISOString() };
    await writeJsonAtomic(path.join(DATA_DIR, 'inventory.json'), payload, clientId);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save inventory.json', details: String(err) });
  }
});

// Member library endpoints
app.get('/api/members', async (_req, res) => {
  try {
    const data = await readJsonFile(path.join(DATA_DIR, 'members.json'));
    res.json(data);
  } catch {
    res.json({ version: '1.0.0', updatedAt: new Date().toISOString(), members: [] });
  }
});

app.put('/api/members', async (req, res) => {
  try {
    const clientId = req.header('x-client-id') || undefined;
    const payload = { ...req.body, updatedAt: new Date().toISOString() };
    await writeJsonAtomic(path.join(DATA_DIR, 'members.json'), payload, clientId);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save members.json', details: String(err) });
  }
});

// Layouts listing
app.get('/api/layouts', async (_req, res) => {
  try {
    await fs.mkdir(LAYOUTS_DIR, { recursive: true });
    const files = await fs.readdir(LAYOUTS_DIR);
    const jsonFiles = files.filter((f) => f.endsWith('.json')).sort();
    const summaries = await Promise.all(
      jsonFiles.map(async (file) => {
        const filePath = path.join(LAYOUTS_DIR, file);
        const layoutId = file.replace(/\.json$/, '');
        try {
          const parsed = await readJsonFile<{
            layoutId?: string;
            name?: string;
            description?: string;
            updatedAt?: string;
            objects?: unknown[];
            zones?: unknown[];
          }>(filePath);
          return {
            layoutId: parsed.layoutId || layoutId,
            name: parsed.name || layoutId,
            description: parsed.description || '',
            updatedAt: parsed.updatedAt || '',
            objectCount: Array.isArray(parsed.objects) ? parsed.objects.length : 0,
            zoneCount: Array.isArray(parsed.zones) ? parsed.zones.length : 0,
          };
        } catch {
          return {
            layoutId,
            name: layoutId,
            description: 'Unreadable JSON',
            updatedAt: '',
            objectCount: 0,
            zoneCount: 0,
          };
        }
      })
    );
    res.json({ layouts: summaries });
  } catch (err) {
    res.status(500).json({ error: 'Failed to list layouts', details: String(err) });
  }
});

// Get single layout
app.get('/api/layouts/:layoutId', async (req, res) => {
  try {
    const layoutId = sanitizeLayoutId(req.params.layoutId);
    const filePath = path.join(LAYOUTS_DIR, `${layoutId}.json`);
    const data = await readJsonFile(filePath);
    res.json(data);
  } catch (err) {
    res.status(404).json({ error: 'Layout not found', details: String(err) });
  }
});

// Save or create layout
app.put('/api/layouts/:layoutId', async (req, res) => {
  try {
    const clientId = req.header('x-client-id') || undefined;
    const layoutId = sanitizeLayoutId(req.params.layoutId);
    const filePath = path.join(LAYOUTS_DIR, `${layoutId}.json`);
    const payload = {
      ...req.body,
      layoutId,
      updatedAt: new Date().toISOString(),
    };
    await writeJsonAtomic(filePath, payload, clientId);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save layout', details: String(err) });
  }
});

// Delete layout
app.delete('/api/layouts/:layoutId', async (req, res) => {
  try {
    const layoutId = sanitizeLayoutId(req.params.layoutId);
    if (layoutId === 'current_layout') {
      res.status(400).json({ error: 'Cannot delete primary current_layout' });
      return;
    }
    const filePath = path.join(LAYOUTS_DIR, `${layoutId}.json`);
    await fs.unlink(filePath);
    broadcastEvent('data-changed', {
      scope: 'layouts',
      file: `layouts/${layoutId}.json`,
      action: 'unlink',
      timestamp: new Date().toISOString(),
    });
    res.json({ deleted: layoutId });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete layout', details: String(err) });
  }
});

// Export standalone single-file HTML Viewer (works offline via file://)
app.post('/api/export-viewer', async (req, res) => {
  try {
    const { room, layout, members, config } = req.body as {
      room: unknown;
      layout: { objects?: Array<{ modelPath?: string }>; humanInstances?: Array<{ memberId?: string }> };
      members?: Array<{ characterAsset?: string }>;
      config: { projectTitle?: string };
    };
    if (!room || !layout || !config) {
      res.status(400).json({ error: 'Missing room, layout, or config payload' });
      return;
    }

    const viewerDir = path.join(ROOT_DIR, 'dist-viewer');
    const jsPath = path.join(viewerDir, 'viewer.iife.js');
    const cssPath = path.join(viewerDir, 'viewer.css');

    let jsBundle: string;
    let cssBundle = '';
    try {
      jsBundle = await fs.readFile(jsPath, 'utf-8');
    } catch {
      res.status(500).json({
        error: 'Viewer bundle not found. Please run "npm run build:viewer" first.',
      });
      return;
    }
    try {
      cssBundle = await fs.readFile(cssPath, 'utf-8');
    } catch {
      cssBundle = '';
    }

    // Embed any referenced GLB assets as base64 data URIs so file:// works offline
    const embeddedAssets: Record<string, string> = {};
    const assetsRoot = path.join(ROOT_DIR, 'assets');
    const objects = Array.isArray(layout.objects) ? layout.objects : [];
    const assetPaths = new Set<string>();
    for (const obj of objects) {
      if (obj.modelPath && obj.modelPath.startsWith('/assets/')) assetPaths.add(obj.modelPath);
    }
    if (Array.isArray(members)) {
      for (const m of members) {
        if (m.characterAsset && m.characterAsset.startsWith('/assets/')) assetPaths.add(m.characterAsset);
      }
    }
    if (Array.isArray(layout.humanInstances) && layout.humanInstances.length > 0) {
      assetPaths.add('/assets/characters/lab_member_base.glb');
    }

    for (const mp of assetPaths) {
      if (!embeddedAssets[mp]) {
        const rel = mp.replace(/^\/assets\//, '');
        const absPrimary = path.resolve(assetsRoot, rel);
        const absPublic = path.resolve(ROOT_DIR, 'public', 'assets', rel);
        const candidate = absPrimary.startsWith(assetsRoot) ? absPrimary : null;
        for (const abs of [candidate, absPublic]) {
          if (!abs) continue;
          try {
            const buf = await fs.readFile(abs);
            embeddedAssets[mp] = `data:model/gltf-binary;base64,${buf.toString('base64')}`;
            break;
          } catch {
            // Try next location
          }
        }
      }
    }

    const safeEscapeScript = (s: string) => s.replace(/<\/script/gi, '<\\/script');
    const safeTitle = String(config.projectTitle || 'Lab 3D Layout Viewer')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const payloadJson = safeEscapeScript(
      JSON.stringify({ room, layout, members: members ?? [], config, embeddedAssets })
    );
    const safeJs = safeEscapeScript(jsBundle);

    const html = `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle}</title>
    <style>${cssBundle}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>window.__LAB_VIEWER_DATA__ = ${payloadJson};</script>
    <script>${safeJs}</script>
  </body>
</html>
`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="lab_layout_viewer.html"');
    res.send(html);
  } catch (err) {
    res.status(500).json({ error: 'Failed to export standalone viewer', details: String(err) });
  }
});

// Watch data directory for external changes (e.g. Agent editing JSON files)
const watcher = chokidar.watch(DATA_DIR, {
  ignoreInitial: true,
  awaitWriteFinish: {
    stabilityThreshold: 150,
    pollInterval: 50,
  },
});

function handleFileEvent(action: string, filePath: string) {
  if (!filePath.endsWith('.json')) return;
  const resolved = path.resolve(filePath);
  const recentWrite = selfWrites.get(resolved);
  if (recentWrite && Date.now() - recentWrite.timestamp < SELF_WRITE_WINDOW_MS) {
    return;
  }

  const relative = path.relative(DATA_DIR, resolved).replace(/\\/g, '/');
  let scope: 'room' | 'library' | 'inventory' | 'layout' = 'layout';
  let layoutId: string | undefined;

  if (relative === 'room.json') scope = 'room';
  else if (relative === 'object_library.json') scope = 'library';
  else if (relative === 'inventory.json') scope = 'inventory';
  else if (relative.startsWith('layouts/')) {
    scope = 'layout';
    layoutId = path.basename(relative, '.json');
  }

  console.log(`[data-watcher] External ${action}: ${relative}`);
  broadcastEvent('data-changed', {
    scope,
    layoutId,
    file: relative,
    action,
    timestamp: new Date().toISOString(),
  });
}

watcher
  .on('add', (p) => handleFileEvent('add', p))
  .on('change', (p) => handleFileEvent('change', p))
  .on('unlink', (p) => handleFileEvent('unlink', p));

app.listen(PORT, '127.0.0.1', () => {
  console.log(`[lab-layout-api] Listening on http://127.0.0.1:${PORT}`);
  console.log(`[lab-layout-api] Watching data directory: ${DATA_DIR}`);
});
