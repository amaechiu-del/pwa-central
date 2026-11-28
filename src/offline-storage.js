const DB_VERSION = 1;
export function openOfflineDatabase(name = "domislink-offline", { factory = globalThis.indexedDB } = {}) {
  if (!factory?.open) return Promise.reject(new Error("IndexedDB unavailable"));
  return new Promise((resolve, reject) => {
    const request = factory.open(name, DB_VERSION);
    let abandoned = false;
    request.onblocked = () => {
      abandoned = true;
      reject(new Error("IndexedDB upgrade blocked; close other application tabs"));
    };
    request.onupgradeneeded = () => {
      if (abandoned) { request.transaction.abort(); return; }
      const db = request.result;
      if (!db.objectStoreNames.contains("outbox")) db.createObjectStore("outbox", { keyPath: "id" });
      if (!db.objectStoreNames.contains("metadata")) db.createObjectStore("metadata", { keyPath: "key" });
    };
    request.onsuccess = () => {
      const db = request.result;
      if (abandoned) { db.close(); return; }
      db.onversionchange = () => db.close();
      if (!db.objectStoreNames.contains("outbox") || !db.objectStoreNames.contains("metadata")) {
        db.close(); reject(new Error("IndexedDB schema incomplete; recovery required")); return;
      }
      resolve(db);
    };
    request.onerror = () => reject(request.error || new Error("IndexedDB open failed"));
  });
}
export function transactionComplete(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("Transaction aborted"));
  });
}
export async function enqueueOfflineOperation(db, operation) {
  if (!operation || typeof operation.id !== "string" || !operation.id || typeof operation.type !== "string" || !operation.type || !Number.isFinite(operation.createdAt)) throw new Error("Invalid operation");
  const tx = db.transaction("outbox", "readwrite");
  tx.objectStore("outbox").add(operation);
  await transactionComplete(tx);
  return operation.id;
}
export async function listOfflineOperations(db) {
  const tx = db.transaction("outbox", "readonly");
  const request = tx.objectStore("outbox").getAll();
  const result = new Promise((resolve, reject) => { request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
  const [operations] = await Promise.all([result, transactionComplete(tx)]);
  return operations.sort((a,b) => a.createdAt - b.createdAt);
}
export async function removeOfflineOperation(db, id) {
  const tx = db.transaction("outbox", "readwrite");
  tx.objectStore("outbox").delete(id);
  await transactionComplete(tx);
}
export async function requestPersistentStorage(navigatorObject = globalThis.navigator) {
  if (!navigatorObject?.storage?.persist) return false;
  return Boolean(await navigatorObject.storage.persist());
}
