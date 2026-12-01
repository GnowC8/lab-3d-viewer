import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const VALID_STATUS = new Set(['measured', 'estimated', 'unknown']);

const errors = [];
const assert = (cond, msg) => {
  if (!cond) errors.push(msg);
};

async function readJson(filePath) {
  const raw = await fs.readFile(filePath, 'utf-8');
  return JSON.parse(raw);
}

async function main() {
  // 1. Validate room.json
  const room = await readJson(path.join(DATA_DIR, 'room.json'));
  assert(room && typeof room === 'object', 'room.json must be an object');
  assert(room.dimensionsMm?.widthX > 0, 'room.json widthX must be > 0');
  assert(room.dimensionsMm?.depthZ > 0, 'room.json depthZ must be > 0');
  assert(room.dimensionsMm?.heightY > 0, 'room.json heightY must be > 0');
  assert(VALID_STATUS.has(room.verificationStatus), `room.json invalid verificationStatus: ${room.verificationStatus}`);

  // 2. Validate object_library.json
  const library = await readJson(path.join(DATA_DIR, 'object_library.json'));
  assert(Array.isArray(library?.templates), 'object_library.json templates must be an array');
  const templateIds = new Set();
  for (const tpl of library.templates || []) {
    assert(Boolean(tpl.templateId), 'Library template missing templateId');
    assert(!templateIds.has(tpl.templateId), `Duplicate templateId: ${tpl.templateId}`);
    templateIds.add(tpl.templateId);
    assert(Boolean(tpl.geometryType), `Template ${tpl.templateId} missing geometryType`);
    assert(
      tpl.defaultDimensionsMm?.width > 0 &&
        tpl.defaultDimensionsMm?.depth > 0 &&
        tpl.defaultDimensionsMm?.height > 0,
      `Template ${tpl.templateId} must have positive defaultDimensionsMm`
    );
  }

  // 3. Validate members.json
  const membersFile = await readJson(path.join(DATA_DIR, 'members.json'));
  assert(Array.isArray(membersFile?.members), 'members.json members must be an array');
  const memberIds = new Set();
  for (const m of membersFile.members || []) {
    assert(Boolean(m.memberId), 'Member missing memberId');
    assert(!memberIds.has(m.memberId), `Duplicate memberId: ${m.memberId}`);
    memberIds.add(m.memberId);
    assert(m.height > 0, `Member ${m.memberId} height must be > 0`);
  }

  // 4. Validate layouts/*.json
  const layoutsDir = path.join(DATA_DIR, 'layouts');
  const layoutFiles = (await fs.readdir(layoutsDir)).filter((f) => f.endsWith('.json'));
  assert(layoutFiles.length > 0, 'At least one layout JSON must exist in data/layouts/');
  for (const file of layoutFiles) {
    const layout = await readJson(path.join(layoutsDir, file));
    assert(Boolean(layout.layoutId), `${file} missing layoutId`);
    assert(Array.isArray(layout.objects), `${file} objects must be an array`);
    const objIds = new Set();
    for (const obj of layout.objects || []) {
      assert(Boolean(obj.id), `${file} object missing id`);
      assert(!objIds.has(obj.id), `${file} duplicate object id: ${obj.id}`);
      objIds.add(obj.id);
      assert(
        obj.dimensionsMm?.width > 0 &&
          obj.dimensionsMm?.depth > 0 &&
          obj.dimensionsMm?.height > 0,
        `${file} object ${obj.id} must have positive dimensionsMm`
      );
      assert(
        VALID_STATUS.has(obj.verificationStatus),
        `${file} object ${obj.id} invalid verificationStatus: ${obj.verificationStatus}`
      );
    }
  }

  if (errors.length > 0) {
    console.error(`Data validation failed with ${errors.length} error(s):`);
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }

  console.log(
    `Data validation passed: room.json, ${templateIds.size} templates, ${memberIds.size} members, ${layoutFiles.length} layout(s).`
  );
}

main().catch((err) => {
  console.error('Data validation crashed:', err);
  process.exit(1);
});
