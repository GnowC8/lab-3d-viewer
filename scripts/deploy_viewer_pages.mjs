import fs from 'node:fs/promises';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const ASSETS_DIR = path.join(ROOT_DIR, 'assets');
const VIEWER_DIST_DIR = path.join(ROOT_DIR, 'dist-viewer');
const DEPLOY_DIR = path.join(ROOT_DIR, 'deploy-viewer');
const TARGET_REMOTE = 'https://github.com/GnowC8/lab-3d-viewer.git';

async function readJsonSafe(filePath, fallback) {
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function main() {
  console.log('[1/4] Reading room, layout, members, and built viewer bundle...');
  const room = await readJsonSafe(path.join(DATA_DIR, 'room.json'), null);
  const layout = await readJsonSafe(path.join(DATA_DIR, 'layouts', 'current_layout.json'), null);
  const membersFile = await readJsonSafe(path.join(DATA_DIR, 'members.json'), { members: [] });
  const members = Array.isArray(membersFile?.members) ? membersFile.members : [];

  if (!room || !layout) {
    throw new Error('Missing data/room.json or data/layouts/current_layout.json');
  }

  const jsBundle = await fs.readFile(path.join(VIEWER_DIST_DIR, 'viewer.iife.js'), 'utf-8');
  let cssBundle = '';
  try {
    cssBundle = await fs.readFile(path.join(VIEWER_DIST_DIR, 'viewer.css'), 'utf-8');
  } catch {
    cssBundle = '';
  }

  console.log('[2/4] Embedding referenced 3D GLB assets...');
  const embeddedAssets = {};
  const assetPaths = new Set();

  for (const obj of layout.objects || []) {
    if (obj.modelPath && obj.modelPath.startsWith('/assets/')) {
      assetPaths.add(obj.modelPath);
    }
  }
  for (const m of members) {
    if (m.characterAsset && m.characterAsset.startsWith('/assets/')) {
      assetPaths.add(m.characterAsset);
    }
  }
  if (Array.isArray(layout.humanInstances) && layout.humanInstances.length > 0) {
    assetPaths.add('/assets/characters/lab_member_base.glb');
  }

  for (const mp of assetPaths) {
    const rel = mp.replace(/^\/assets\//, '');
    const candidates = [
      path.resolve(ASSETS_DIR, rel),
      path.resolve(ROOT_DIR, 'public', 'assets', rel),
    ];
    let loaded = false;
    for (const abs of candidates) {
      try {
        const buf = await fs.readFile(abs);
        embeddedAssets[mp] = `data:model/gltf-binary;base64,${buf.toString('base64')}`;
        loaded = true;
        break;
      } catch {
        // Try next candidate
      }
    }
    if (!loaded) {
      console.warn(`  Warning: Missing optional asset ${mp}`);
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const config = {
    projectTitle: 'Mechatronics Lab',
    layoutVersion: '1.2',
    exportDate: today,
    defaultCameraView: 'perspective',
    defaultZoneVisibility: 'overview',
    defaultAnnotationVisibility: false,
    enableMeasurement: true,
    includeObjectInfo: true,
    includeZoneDescription: true,
  };

  const safeEscapeScript = (s) => s.replace(/<\/script/gi, '<\\/script');
  const safeTitle = String(config.projectTitle)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const payloadJson = safeEscapeScript(
    JSON.stringify({ room, layout, members, config, embeddedAssets })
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

  console.log('[3/4] Writing deploy-viewer/index.html...');
  await fs.mkdir(DEPLOY_DIR, { recursive: true });
  await fs.writeFile(path.join(DEPLOY_DIR, 'index.html'), html, 'utf-8');

  console.log('[4/4] Committing and pushing to GitHub Pages (branch: main)...');
  execSync(`git remote set-url origin ${TARGET_REMOTE}`, { cwd: DEPLOY_DIR, stdio: 'inherit' });
  execSync('git add index.html', { cwd: DEPLOY_DIR, stdio: 'inherit' });

  const status = execSync('git status --porcelain', { cwd: DEPLOY_DIR }).toString().trim();
  if (!status) {
    console.log('deploy-viewer/index.html is already up to date.');
    return;
  }

  execSync(`git commit -m "Deploy latest 3D Lab Viewer (${today})"`, {
    cwd: DEPLOY_DIR,
    stdio: 'inherit',
  });
  execSync('git push origin main', { cwd: DEPLOY_DIR, stdio: 'inherit' });
  console.log('Successfully deployed to https://gnowc8.github.io/lab-3d-viewer/');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
