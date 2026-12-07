import assert from "node:assert/strict";
import { test } from "node:test";
import { asStorageValue, persistSaveMessage } from "./idb-storage.ts";

test("asStorageValue reads zustand persist JSON", () => {
  const raw = JSON.stringify({
    state: { settings: { last4: "5935" }, reports: [{ id: "a" }] },
    version: 0,
  });
  const value = asStorageValue(raw);
  assert.ok(value);
  assert.equal(value?.version, 0);
  assert.equal((value?.state as { settings: { last4: string } }).settings.last4, "5935");
  assert.equal((value?.state as { reports: { id: string }[] }).reports[0].id, "a");
});

test("asStorageValue reads a bare state object from IndexedDB", () => {
  const value = asStorageValue({
    state: { settings: {}, reports: [] },
    version: 1,
  });
  assert.deepEqual(value?.state, { settings: {}, reports: [] });
});

test("quota errors get a field-readable message", () => {
  const err = new DOMException("full", "QuotaExceededError");
  assert.match(persistSaveMessage(err), /full/i);
});

// A tiny stand-in for the phone's IndexedDB. `mode` controls what the next saves do:
// "drop" aborts with no error object (what iPhone Safari does after the camera or photo
// picker closes the connection), "ok" stores the value.
function fakeIndexedDb() {
  const data = new Map<string, unknown>();
  const ctl = { mode: [] as string[], opens: 0 };
  const makeDb = () => ({
    objectStoreNames: { contains: () => true },
    close() {},
    transaction() {
      const mode = ctl.mode.shift() ?? "ok";
      const tx: Record<string, unknown> & { error: null } = { error: null };
      tx.objectStore = () => ({
        put(v: unknown, k: string) {
          setTimeout(() => {
            if (mode === "drop") (tx.onabort as () => void)?.();
            else {
              data.set(k, v);
              (tx.oncomplete as () => void)?.();
            }
          });
        },
        get(k: string) {
          const req: Record<string, unknown> = {};
          setTimeout(() => {
            req.result = data.get(k);
            (req.onsuccess as () => void)?.();
          });
          return req;
        },
      });
      return tx;
    },
  });
  const idb = {
    open() {
      ctl.opens++;
      const req: Record<string, unknown> = {};
      setTimeout(() => {
        req.result = makeDb();
        (req.onsuccess as () => void)?.();
      });
      return req;
    },
  };
  return { idb, data, ctl };
}

test("a dropped connection is reopened and the save goes through", async () => {
  const { idb, data, ctl } = fakeIndexedDb();
  (globalThis as { indexedDB?: unknown }).indexedDB = idb;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: () => null, removeItem() {}, setItem() { throw new Error("full"); },
  };
  const { visaIdbStorage, onVisaSaveError } = await import("./idb-storage.ts");
  const messages: string[] = [];
  onVisaSaveError((m) => messages.push(m));
  ctl.mode = ["drop"];
  await visaIdbStorage.setItem("k", { state: { settings: {}, reports: [] } } as never);
  assert.ok(data.has("k"));
  assert.equal(ctl.opens, 2);
  assert.deepEqual(messages, [""]);

  // Both tries fail and the small store is full: no throw (that was the "Unknown error" card),
  // just the red "Could not save" bar.
  ctl.mode = ["drop", "drop"];
  await visaIdbStorage.setItem("k2", { state: { settings: {}, reports: [] } } as never);
  assert.ok(!data.has("k2"));
  assert.match(messages.at(-1)!, /Could not save/);
});
