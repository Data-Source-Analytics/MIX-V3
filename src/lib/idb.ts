// MIX — IndexedDB persistence for projects (offline-first gallery)
import type { LayerMeta } from './drawing/types';

export interface StoredLayer extends LayerMeta {
  blob: Blob;
}

export interface ProjectMeta {
  id: string;
  name: string;
  width: number;
  height: number;
  background: string | null;
  activeLayerId: string;
  layers: LayerMeta[];
  updatedAt: number;
  thumb: string; // dataURL
}

export interface ProjectRecord extends ProjectMeta {
  stored: StoredLayer[];
}

const DB_NAME = 'mix-studio';
const DB_VERSION = 2;
const META = 'projects';
const LAYERS = 'projectLayers';
const TIMELAPSE = 'timelapse';

let dbPromise: Promise<IDBDatabase> | null = null;

function openWithVersion(version: number): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, version);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(META)) db.createObjectStore(META, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(LAYERS)) db.createObjectStore(LAYERS, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(TIMELAPSE)) db.createObjectStore(TIMELAPSE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = (async () => {
    let db = await openWithVersion(DB_VERSION);
    if (
      !db.objectStoreNames.contains(META) ||
      !db.objectStoreNames.contains(LAYERS) ||
      !db.objectStoreNames.contains(TIMELAPSE)
    ) {
      // The database exists at the same version but without our stores
      // (e.g. created empty by an external open). Bump the version to
      // force an upgrade and re-create the stores.
      const v = db.version;
      db.close();
      db = await openWithVersion(v + 1);
    }
    return db;
  })().catch((err) => {
    dbPromise = null; // allow retry after failure
    throw err;
  });
  return dbPromise;
}

function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDB().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const req = fn(t.objectStore(store));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      })
  );
}

export async function saveProject(record: ProjectRecord): Promise<void> {
  const { stored, ...meta } = record;
  await tx(META, 'readwrite', (s) => s.put(meta) as unknown as IDBRequest<IDBValidKey>);
  await tx(LAYERS, 'readwrite', (s) =>
    s.put({ id: record.id, stored }) as unknown as IDBRequest<IDBValidKey>
  );
}

export async function listProjects(): Promise<ProjectMeta[]> {
  const all = await tx<ProjectMeta[]>(META, 'readonly', (s) => s.getAll() as IDBRequest<ProjectMeta[]>);
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function loadProject(id: string): Promise<ProjectRecord | null> {
  const meta = await tx<ProjectMeta | undefined>(META, 'readonly', (s) => s.get(id) as IDBRequest<ProjectMeta | undefined>);
  if (!meta) return null;
  const layersRec = await tx<{ id: string; stored: StoredLayer[] } | undefined>(
    LAYERS,
    'readonly',
    (s) => s.get(id) as IDBRequest<{ id: string; stored: StoredLayer[] } | undefined>
  );
  return { ...meta, stored: layersRec?.stored ?? [] };
}

export async function deleteProject(id: string): Promise<void> {
  await tx(META, 'readwrite', (s) => s.delete(id) as unknown as IDBRequest<undefined>);
  await tx(LAYERS, 'readwrite', (s) => s.delete(id) as unknown as IDBRequest<undefined>);
  await tx(TIMELAPSE, 'readwrite', (s) => s.delete(id) as unknown as IDBRequest<undefined>);
}

export async function renameProject(id: string, name: string): Promise<void> {
  const meta = await tx<ProjectMeta | undefined>(META, 'readonly', (s) => s.get(id) as IDBRequest<ProjectMeta | undefined>);
  if (!meta) return;
  meta.name = name;
  await tx(META, 'readwrite', (s) => s.put(meta) as unknown as IDBRequest<IDBValidKey>);
}

export async function wipeAll(): Promise<void> {
  await tx(META, 'readwrite', (s) => s.clear() as unknown as IDBRequest<undefined>);
  await tx(LAYERS, 'readwrite', (s) => s.clear() as unknown as IDBRequest<undefined>);
  await tx(TIMELAPSE, 'readwrite', (s) => s.clear() as unknown as IDBRequest<undefined>);
}

/* ------------------------------ timelapse -------------------------------- */

export async function saveTimelapse(id: string, frames: string[]): Promise<void> {
  await tx(TIMELAPSE, 'readwrite', (s) =>
    s.put({ id, frames }) as unknown as IDBRequest<IDBValidKey>
  );
}

export async function loadTimelapse(id: string): Promise<string[]> {
  const rec = await tx<{ id: string; frames: string[] } | undefined>(
    TIMELAPSE,
    'readonly',
    (s) => s.get(id) as IDBRequest<{ id: string; frames: string[] } | undefined>
  );
  return rec?.frames ?? [];
}

export async function deleteTimelapse(id: string): Promise<void> {
  await tx(TIMELAPSE, 'readwrite', (s) => s.delete(id) as unknown as IDBRequest<undefined>);
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
  });
}
