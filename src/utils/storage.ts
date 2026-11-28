import { CreativeProject, TaskItem } from '../types';

const DB_NAME = 'folio_personal_archive_db';
const DB_VERSION = 1;
const STORE_STATE = 'state';
const STORE_BLOBS = 'blobs';
const STATE_KEY = 'workspace_v1';

export const IDB_BLOB_PREFIX = 'idb://';
export const MAX_VIDEO_BYTES = 150 * 1024 * 1024; // 150 MB
export const MAX_ASSET_BYTES = 30 * 1024 * 1024;  // 30 MB

export interface PersistedWorkspace {
  schemaVersion: number;
  projects: CreativeProject[];
  tasks: TaskItem[];
  activeModuleByProject: Record<string, string>;
  isDemoMode: boolean;
  savedAt: string;
}

/** 内存缓存：idb://key -> live blob: ObjectURL */
const blobUrlCache = new Map<string, string>();
/** 反向映射：live blob: ObjectURL -> idb://key（用于落盘时还原为持久 key） */
const urlToKeyMap = new Map<string, string>();

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('当前环境不支持 IndexedDB'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE);
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('打开本地数据库失败'));
  });
}

/** 将本地上传的文件持久化存入 IndexedDB，返回可渲染的 ObjectURL */
export async function saveFileToBlobStore(
  file: File
): Promise<{ blobKey: string; objectUrl: string }> {
  const isVideo = file.type.startsWith('video/');
  const limit = isVideo ? MAX_VIDEO_BYTES : MAX_ASSET_BYTES;
  if (file.size > limit) {
    const limitMb = Math.round(limit / (1024 * 1024));
    throw new Error(
      isVideo
        ? `本地网页版建议上传 ${limitMb}MB 以内的压缩审片视频，更大母版建议粘贴下方交付链接`
        : `单个附件建议不超过 ${limitMb}MB`
    );
  }

  const blobKey = `${IDB_BLOB_PREFIX}${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;

  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, 'readwrite');
      tx.objectStore(STORE_BLOBS).put(file, blobKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('IndexedDB 写入媒体失败，回退至本次会话内存预览：', err);
  }

  const objectUrl = URL.createObjectURL(file);
  blobUrlCache.set(blobKey, objectUrl);
  urlToKeyMap.set(objectUrl, blobKey);
  return { blobKey, objectUrl };
}

/** 释放并删除不再使用的本地媒体资源 */
export async function revokeAndDeleteMedia(url?: string): Promise<void> {
  if (!url) return;
  const blobKey = urlToKeyMap.get(url);
  if (url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
  if (!blobKey) return;

  blobUrlCache.delete(blobKey);
  urlToKeyMap.delete(url);

  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_BLOBS, 'readwrite');
      tx.objectStore(STORE_BLOBS).delete(blobKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // 忽略清理异常
  }
}

async function resolveBlobKeyToUrl(
  db: IDBDatabase,
  maybeKey?: string
): Promise<string> {
  if (!maybeKey) return '';
  if (!maybeKey.startsWith(IDB_BLOB_PREFIX)) return maybeKey;

  const cached = blobUrlCache.get(maybeKey);
  if (cached) return cached;

  const blob = await new Promise<Blob | undefined>((resolve) => {
    const tx = db.transaction(STORE_BLOBS, 'readonly');
    const req = tx.objectStore(STORE_BLOBS).get(maybeKey);
    req.onsuccess = () => resolve(req.result as Blob | undefined);
    req.onerror = () => resolve(undefined);
  });

  if (!blob) return '';
  const url = URL.createObjectURL(blob);
  blobUrlCache.set(maybeKey, url);
  urlToKeyMap.set(url, maybeKey);
  return url;
}

function dehydrateUrl(url?: string): string {
  if (!url) return '';
  return urlToKeyMap.get(url) ?? url;
}

/** 将内存中的 projects 转换为可安全落盘的结构（ObjectURL -> idb://key） */
function dehydrateProjects(projects: CreativeProject[]): CreativeProject[] {
  return projects.map((p) => ({
    ...p,
    customIcon:
      p.customIcon?.type === 'image'
        ? { type: 'image', src: dehydrateUrl(p.customIcon.src) }
        : p.customIcon,
    finalDeliverable: p.finalDeliverable
      ? {
          ...p.finalDeliverable,
          mediaUrl: dehydrateUrl(p.finalDeliverable.mediaUrl),
        }
      : undefined,
    versions: p.versions.map((v) => ({
      ...v,
      images: v.images.map((img) => ({ ...img, src: dehydrateUrl(img.src) })),
      attachments: v.attachments?.map((att) => ({
        ...att,
        url: att.url ? dehydrateUrl(att.url) : undefined,
      })),
    })),
  }));
}

/** 启动时将 idb://key 重新水合为浏览器可渲染的 ObjectURL */
async function hydrateProjects(
  db: IDBDatabase,
  projects: CreativeProject[]
): Promise<CreativeProject[]> {
  return Promise.all(
    projects.map(async (p) => {
      const customIcon =
        p.customIcon?.type === 'image'
          ? {
              type: 'image' as const,
              src: await resolveBlobKeyToUrl(db, p.customIcon.src),
            }
          : p.customIcon;

      const finalDeliverable = p.finalDeliverable
        ? {
            ...p.finalDeliverable,
            mediaUrl: await resolveBlobKeyToUrl(db, p.finalDeliverable.mediaUrl),
          }
        : undefined;

      const versions = await Promise.all(
        p.versions.map(async (v) => ({
          ...v,
          images: await Promise.all(
            v.images.map(async (img) => ({
              ...img,
              src: await resolveBlobKeyToUrl(db, img.src),
            }))
          ),
          attachments: v.attachments
            ? await Promise.all(
                v.attachments.map(async (att) => ({
                  ...att,
                  url: att.url
                    ? await resolveBlobKeyToUrl(db, att.url)
                    : undefined,
                }))
              )
            : undefined,
        }))
      );

      return { ...p, customIcon, finalDeliverable, versions };
    })
  );
}

/** 读取已持久化的工作台状态（首次返回 null） */
export async function loadPersistedWorkspace(): Promise<PersistedWorkspace | null> {
  try {
    const db = await openDB();
    const raw = await new Promise<PersistedWorkspace | undefined>((resolve) => {
      const tx = db.transaction(STORE_STATE, 'readonly');
      const req = tx.objectStore(STORE_STATE).get(STATE_KEY);
      req.onsuccess = () => resolve(req.result as PersistedWorkspace | undefined);
      req.onerror = () => resolve(undefined);
    });
    if (!raw || !Array.isArray(raw.projects)) return null;
    const hydratedProjects = await hydrateProjects(db, raw.projects);
    return {
      ...raw,
      projects: hydratedProjects,
    };
  } catch (err) {
    console.warn('读取 IndexedDB 失败，使用内置初始数据：', err);
    return null;
  }
}

/** 保存工作台全部状态至 IndexedDB */
export async function savePersistedWorkspace(
  workspace: Omit<PersistedWorkspace, 'schemaVersion' | 'savedAt'>
): Promise<void> {
  try {
    const db = await openDB();
    const payload: PersistedWorkspace = {
      schemaVersion: 1,
      savedAt: new Date().toISOString(),
      projects: dehydrateProjects(workspace.projects),
      tasks: workspace.tasks,
      activeModuleByProject: workspace.activeModuleByProject,
      isDemoMode: workspace.isDemoMode,
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readwrite');
      tx.objectStore(STORE_STATE).put(payload, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('保存工作台状态失败：', err);
  }
}

/** 统计本地 IndexedDB 媒体文件数量 */
export async function getBlobStoreCount(): Promise<number> {
  try {
    const db = await openDB();
    return await new Promise<number>((resolve) => {
      const tx = db.transaction(STORE_BLOBS, 'readonly');
      const req = tx.objectStore(STORE_BLOBS).count();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(0);
    });
  } catch {
    return 0;
  }
}

/** 清空本地全部 IndexedDB 数据（用于重置或清空缓存） */
export async function clearAllPersistedData(): Promise<void> {
  blobUrlCache.forEach((url) => {
    if (url.startsWith('blob:')) URL.revokeObjectURL(url);
  });
  blobUrlCache.clear();
  urlToKeyMap.clear();

  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction([STORE_STATE, STORE_BLOBS], 'readwrite');
      tx.objectStore(STORE_STATE).clear();
      tx.objectStore(STORE_BLOBS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // 忽略异常
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** 导出便携式 JSON 备份包（小图片自动内嵌 Base64，大视频保留元信息） */
export async function exportWorkspaceBackupJson(
  workspace: Omit<PersistedWorkspace, 'schemaVersion' | 'savedAt'>
): Promise<string> {
  const db = await openDB().catch(() => null);
  const inlineMediaIfSmall = async (url?: string): Promise<string> => {
    if (!url) return '';
    if (url.startsWith('data:')) return url;
    const key = urlToKeyMap.get(url);
    if (!key || !db) return '';
    const blob = await new Promise<Blob | undefined>((resolve) => {
      const tx = db.transaction(STORE_BLOBS, 'readonly');
      const req = tx.objectStore(STORE_BLOBS).get(key);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => resolve(undefined);
    });
    // 超过 8MB 的视频/大附件不内嵌进 JSON 防止导出卡死
    if (!blob || blob.size > 8 * 1024 * 1024) return '';
    return blobToDataUrl(blob);
  };

  const exportedProjects = await Promise.all(
    workspace.projects.map(async (p) => ({
      ...p,
      customIcon:
        p.customIcon?.type === 'image'
          ? {
              type: 'image' as const,
              src: await inlineMediaIfSmall(p.customIcon.src),
            }
          : p.customIcon,
      finalDeliverable: p.finalDeliverable
        ? {
            ...p.finalDeliverable,
            mediaUrl: await inlineMediaIfSmall(p.finalDeliverable.mediaUrl),
          }
        : undefined,
      versions: await Promise.all(
        p.versions.map(async (v) => ({
          ...v,
          images: await Promise.all(
            v.images.map(async (img) => ({
              ...img,
              src: await inlineMediaIfSmall(img.src),
            }))
          ),
          attachments: v.attachments?.map((att) => ({
            ...att,
            url: undefined,
          })),
        }))
      ),
    }))
  );

  const backup: PersistedWorkspace = {
    schemaVersion: 1,
    savedAt: new Date().toISOString(),
    projects: exportedProjects,
    tasks: workspace.tasks,
    activeModuleByProject: workspace.activeModuleByProject,
    isDemoMode: false,
  };

  return JSON.stringify(backup, null, 2);
}

/** 校验并解析导入的 JSON 备份文件 */
export function parseWorkspaceBackupJson(text: string): PersistedWorkspace {
  const parsed = JSON.parse(text) as Partial<PersistedWorkspace>;
  if (
    !parsed ||
    !Array.isArray(parsed.projects) ||
    !Array.isArray(parsed.tasks)
  ) {
    throw new Error('备份文件格式不正确，请选择由「个人归档室」导出的 JSON 文件');
  }
  return {
    schemaVersion: parsed.schemaVersion ?? 1,
    savedAt: parsed.savedAt ?? new Date().toISOString(),
    projects: parsed.projects,
    tasks: parsed.tasks,
    activeModuleByProject: parsed.activeModuleByProject ?? {},
    isDemoMode: false,
  };
}
