import type {
  InventoryFile,
  LayoutData,
  LayoutSummary,
  MemberLibraryFile,
  MemberProfile,
  ObjectLibraryFile,
  RoomConfig,
  ViewerExportConfig,
} from '../types/lab';

export const CLIENT_ID = `web-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'x-client-id': CLIENT_ID,
};

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  return (await res.json()) as T;
}

export async function fetchRoom(): Promise<RoomConfig> {
  return handleResponse<RoomConfig>(await fetch('/api/room'));
}

export async function saveRoom(room: RoomConfig): Promise<RoomConfig> {
  return handleResponse<RoomConfig>(
    await fetch('/api/room', {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify(room),
    })
  );
}

export async function fetchLibrary(): Promise<ObjectLibraryFile> {
  return handleResponse<ObjectLibraryFile>(await fetch('/api/library'));
}

export async function fetchInventory(): Promise<InventoryFile> {
  return handleResponse<InventoryFile>(await fetch('/api/inventory'));
}

export async function fetchMembers(): Promise<MemberLibraryFile> {
  return handleResponse<MemberLibraryFile>(await fetch('/api/members'));
}

export async function saveMembers(file: MemberLibraryFile): Promise<MemberLibraryFile> {
  return handleResponse<MemberLibraryFile>(
    await fetch('/api/members', {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify(file),
    })
  );
}

export async function fetchLayoutsList(): Promise<LayoutSummary[]> {
  const data = await handleResponse<{ layouts: LayoutSummary[] }>(await fetch('/api/layouts'));
  return data.layouts;
}

export async function fetchLayout(layoutId: string): Promise<LayoutData> {
  return handleResponse<LayoutData>(await fetch(`/api/layouts/${encodeURIComponent(layoutId)}`));
}

export async function saveLayout(layout: LayoutData): Promise<LayoutData> {
  return handleResponse<LayoutData>(
    await fetch(`/api/layouts/${encodeURIComponent(layout.layoutId)}`, {
      method: 'PUT',
      headers: JSON_HEADERS,
      body: JSON.stringify(layout),
    })
  );
}

export async function deleteLayoutApi(layoutId: string): Promise<void> {
  await handleResponse(
    await fetch(`/api/layouts/${encodeURIComponent(layoutId)}`, {
      method: 'DELETE',
      headers: JSON_HEADERS,
    })
  );
}

export async function exportStandaloneViewerHtml(payload: {
  room: RoomConfig;
  layout: LayoutData;
  members?: MemberProfile[];
  config: ViewerExportConfig;
}): Promise<string> {
  const res = await fetch('/api/export-viewer', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Export HTML ${res.status}: ${text}`);
  }
  return await res.text();
}
