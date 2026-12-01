const IDB_NAME = "weverse_live_vod_vault_v1";
const IDB_STORE = "recordings";

function openVodIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = window.indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IDB open failed"));
  });
}

export async function saveVodBlobToIdb(
  liveId: number,
  blob: Blob
): Promise<void> {
  try {
    const db = await openVodIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(blob, String(liveId));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore IDB quota/unavailable errors
  }
}

export async function loadVodBlobFromIdb(liveId: number): Promise<Blob | null> {
  try {
    const db = await openVodIdb();
    const blob = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(String(liveId));
      req.onsuccess = () =>
        resolve(req.result instanceof Blob ? req.result : null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return blob;
  } catch {
    return null;
  }
}

export async function deleteVodBlobFromIdb(liveId: number): Promise<void> {
  try {
    const db = await openVodIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete(String(liveId));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore IDB cleanup errors
  }
}

function triggerBrowserDownload(url: string, filename: string): void {
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function buildSafeVodFilename(
  title: string,
  liveId: number,
  ext: string
): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `${slug || "weverse-live"}-vod-${liveId}.${ext}`;
}

export async function downloadVodRecording(live: {
  id: number;
  title: string;
  playbackUrl?: string | null;
  provider?: string | null;
}): Promise<boolean> {
  if (typeof window === "undefined") return false;

  const idbBlob = await loadVodBlobFromIdb(live.id);
  if (idbBlob && idbBlob.size > 0) {
    const ext = idbBlob.type.includes("mp4") ? "mp4" : "webm";
    const objUrl = URL.createObjectURL(idbBlob);
    triggerBrowserDownload(objUrl, buildSafeVodFilename(live.title, live.id, ext));
    setTimeout(() => URL.revokeObjectURL(objUrl), 4000);
    return true;
  }

  const playbackUrl = live.playbackUrl?.trim();
  if (!playbackUrl || live.provider?.toUpperCase() === "YOUTUBE") {
    return false;
  }

  const extMatch = /\.(mp4|webm|m4v|mov)(?:[?#]|$)/i.exec(playbackUrl);
  const ext = extMatch?.[1]?.toLowerCase() || "mp4";
  const filename = buildSafeVodFilename(live.title, live.id, ext);

  try {
    const res = await fetch(playbackUrl);
    if (!res.ok) throw new Error("Fetch failed");
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    triggerBrowserDownload(objUrl, filename);
    setTimeout(() => URL.revokeObjectURL(objUrl), 4000);
    return true;
  } catch {
    const link = document.createElement("a");
    link.href = playbackUrl;
    link.download = filename;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  }
}
