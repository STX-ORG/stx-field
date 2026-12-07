import type { PersistStorage, StorageValue } from "zustand/middleware";
import type { AppSettings, VisaReport } from "./types";

export type PersistedVisa = {
  settings: AppSettings;
  reports: VisaReport[];
};

const LS_KEY = "stx-visa-packet";
const DB_NAME = "stx-visa-packet";
const STORE = "kv";

let dbPromise: Promise<IDBDatabase> | null = null;
let onSaveError: ((message: string) => void) | null = null;

export function onVisaSaveError(handler: (message: string) => void) {
  onSaveError = handler;
}

export function persistSaveMessage(error: unknown) {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "QuotaExceededError" || name === "NS_ERROR_DOM_QUOTA_REACHED") {
    return "Could not save. Phone storage looks full — delete an old week, then try again.";
  }
  if (error instanceof Error && error.message) {
    return `Could not save this packet (${error.message}).`;
  }
  return "Could not save this packet. Try again, or delete an old week to free space.";
}

function reportSaveError(error: unknown) {
  onSaveError?.(persistSaveMessage(error));
}

// iPhone Safari can drop the database connection while the app is in the background
// (for example while the camera or photo picker is open). A dropped connection makes every
// later save fail, so forget it and open a fresh one, and retry a failed step once.
function forgetDb(db?: IDBDatabase) {
  if (db) {
    try {
      db.close();
    } catch {
      /* already closed */
    }
  }
  dbPromise = null;
}

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
        reject(new Error("IndexedDB is not available"));
        return;
      }
      let req: IDBOpenDBRequest;
      try {
        req = indexedDB.open(DB_NAME, 1);
      } catch (error) {
        dbPromise = null;
        reject(error instanceof Error ? error : new Error("IndexedDB open failed"));
        return;
      }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onclose = () => forgetDb();
        db.onversionchange = () => forgetDb(db);
        resolve(db);
      };
      req.onerror = () => {
        dbPromise = null;
        reject(req.error ?? new Error("IndexedDB open failed"));
      };
      req.onblocked = () => {
        dbPromise = null;
        reject(new Error("IndexedDB is busy (another tab has it open)"));
      };
    });
  }
  return dbPromise;
}

// Safari sometimes fails a step with no error object at all; give it a real one.
function asError(error: DOMException | null | undefined, what: string): Error {
  return error ?? new Error(`${what} failed (phone storage closed)`);
}

function withDb<T>(what: string, run: (db: IDBDatabase) => Promise<T>): Promise<T> {
  const attempt = () =>
    openDb().then((db) =>
      run(db).catch((error) => {
        forgetDb(db);
        throw error;
      }),
    );
  return attempt().catch(() => attempt()).catch((error) => {
    throw error instanceof Error ? error : new Error(`${what} failed`);
  });
}

function idbGet(key: string) {
  return withDb(
    "Reading saved packets",
    (db) =>
      new Promise<unknown>((resolve, reject) => {
        const req = db.transaction(STORE, "readonly").objectStore(STORE).get(key);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => reject(asError(req.error, "Reading saved packets"));
      }),
  );
}

function idbSet(key: string, value: unknown) {
  return withDb(
    "Saving",
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put(value, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(asError(tx.error, "Saving"));
        tx.onabort = () => reject(asError(tx.error, "Saving"));
      }),
  );
}

function idbDel(key: string) {
  return withDb(
    "Deleting",
    (db) =>
      new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(asError(tx.error, "Deleting"));
        tx.onabort = () => reject(asError(tx.error, "Deleting"));
      }),
  );
}

export function asStorageValue(raw: unknown): StorageValue<PersistedVisa> | null {
  let value = raw;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (!value || typeof value !== "object") return null;
  const rec = value as { state?: unknown; version?: number; settings?: unknown; reports?: unknown };
  if (rec.state && typeof rec.state === "object") {
    return rec as StorageValue<PersistedVisa>;
  }
  if ("settings" in rec || "reports" in rec) {
    return { state: rec as PersistedVisa };
  }
  return null;
}

function readLegacyLocal(name: string) {
  try {
    const raw = localStorage.getItem(name);
    return raw ? asStorageValue(raw) : null;
  } catch {
    return null;
  }
}

function clearLegacyLocal(name: string) {
  try {
    localStorage.removeItem(name);
  } catch {
    /* ignore */
  }
}

export const visaIdbStorage: PersistStorage<PersistedVisa> = {
  getItem: async (name) => {
    try {
      const fromIdb = asStorageValue(await idbGet(name));
      if (fromIdb) return fromIdb;
    } catch {
      /* fall through to localStorage */
    }
    const legacy = readLegacyLocal(name);
    if (!legacy) return null;
    try {
      await idbSet(name, legacy);
      clearLegacyLocal(name);
    } catch {
      /* keep using the local copy for this session */
    }
    return legacy;
  },
  setItem: async (name, value) => {
    try {
      await idbSet(name, value);
      clearLegacyLocal(name);
      onSaveError?.("");
    } catch (error) {
      reportSaveError(error);
      try {
        localStorage.setItem(name, JSON.stringify(value));
        onSaveError?.(
          persistSaveMessage(error) + " Saved a backup in the small phone store — delete old weeks.",
        );
      } catch {
        // Never throw from here: nothing would catch it and the app would show an error card.
        // The red "Could not save" bar from reportSaveError above tells the user instead.
      }
    }
  },
  removeItem: async (name) => {
    try {
      await idbDel(name);
    } catch (error) {
      reportSaveError(error);
    }
    clearLegacyLocal(name);
  },
};

export const VISA_PERSIST_NAME = LS_KEY;
