/* Bounded, versioned IndexedDB storage for optional offline transit details. */
(function registerIstgahyabOfflineData(root) {
  "use strict";

  const DB_NAME = "istgahyab-offline-data";
  const DB_VERSION = 1;
  const STORE_NAMES = ["map-data", "nearby-places", "timetables"];
  const POLICIES = Object.freeze({
    "map-data": { maxRecords: 6, maxBytes: 250_000 },
    "nearby-places": { maxRecords: 6, maxBytes: 450_000 },
    timetables: { maxRecords: 7, maxBytes: 600_000 },
  });
  let databasePromise = null;
  const writeQueues = new Map();

  function isSupported() {
    return Boolean(root.indexedDB && typeof root.indexedDB.open === "function");
  }

  function getPolicy(storeName) {
    return POLICIES[storeName] || null;
  }

  function requestResult(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("IndexedDB request failed"));
    });
  }

  function transactionComplete(transaction) {
    return new Promise((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error("IndexedDB transaction failed"));
      transaction.onabort = () => reject(transaction.error || new Error("IndexedDB transaction aborted"));
    });
  }

  function openDatabase() {
    if (!isSupported()) return Promise.resolve(null);
    if (databasePromise) return databasePromise;
    databasePromise = new Promise((resolve, reject) => {
      const request = root.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        STORE_NAMES.forEach((storeName) => {
          if (!database.objectStoreNames.contains(storeName)) database.createObjectStore(storeName, { keyPath: "key" });
        });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("IndexedDB is unavailable"));
    }).catch(() => {
      databasePromise = null;
      return null;
    });
    return databasePromise;
  }

  function makeKey(scope, version) {
    return `${String(scope)}@${String(version)}`;
  }

  async function read(storeName, scope, version) {
    const policy = getPolicy(storeName);
    const database = await openDatabase();
    if (!policy || !database) return null;
    try {
      const transaction = database.transaction(storeName, "readonly");
      const record = await requestResult(transaction.objectStore(storeName).get(makeKey(scope, version)));
      if (!record || record.version !== version || record.scope !== scope || record.size > policy.maxBytes) return null;
      return record.value;
    } catch {
      return null;
    }
  }

  function write(storeName, scope, version, value) {
    if (!getPolicy(storeName)) return Promise.resolve(false);
    const previous = writeQueues.get(storeName) || Promise.resolve();
    const next = previous.catch(() => {}).then(() => writeRecord(storeName, scope, version, value));
    writeQueues.set(storeName, next);
    next.finally(() => {
      if (writeQueues.get(storeName) === next) writeQueues.delete(storeName);
    }).catch(() => {});
    return next;
  }

  async function writeRecord(storeName, scope, version, value) {
    const policy = getPolicy(storeName);
    const database = await openDatabase();
    if (!policy || !database || !scope || !version) return false;

    let serialized;
    try {
      serialized = JSON.stringify(value);
    } catch {
      return false;
    }
    const size = typeof Blob === "function"
      ? new Blob([serialized]).size
      : typeof root.TextEncoder === "function"
        ? new root.TextEncoder().encode(serialized).byteLength
        : serialized.length;
    if (size > policy.maxBytes) return false;

    try {
      const readTransaction = database.transaction(storeName, "readonly");
      const records = await requestResult(readTransaction.objectStore(storeName).getAll());
      const key = makeKey(scope, version);
      const scopedOldRecords = records.filter((record) => record.scope === scope && record.key !== key);
      const otherRecords = records
        .filter((record) => record.scope !== scope && record.key !== key)
        .sort((left, right) => left.updatedAt - right.updatedAt);
      const excess = Math.max(0, otherRecords.length - (policy.maxRecords - 1));
      const keysToDelete = [...scopedOldRecords, ...otherRecords.slice(0, excess)].map((record) => record.key);

      const transaction = database.transaction(storeName, "readwrite");
      const store = transaction.objectStore(storeName);
      keysToDelete.forEach((recordKey) => store.delete(recordKey));
      store.put({ key, scope, version, value, size, updatedAt: Date.now() });
      await transactionComplete(transaction);
      return true;
    } catch {
      return false;
    }
  }

  async function clear() {
    // Finish writes already requested before clearing every managed store.
    await Promise.all([...writeQueues.values()].map((queue) => queue.catch(() => {})));
    const database = await openDatabase();
    if (!database) return false;
    try {
      const transaction = database.transaction(STORE_NAMES, "readwrite");
      STORE_NAMES.forEach((storeName) => transaction.objectStore(storeName).clear());
      await transactionComplete(transaction);
      return true;
    } catch {
      return false;
    }
  }

  async function getStats() {
    const database = await openDatabase();
    if (!database) return { supported: false, records: 0, bytes: 0 };
    try {
      const transaction = database.transaction(STORE_NAMES, "readonly");
      const records = (await Promise.all(STORE_NAMES.map((storeName) => requestResult(transaction.objectStore(storeName).getAll())))).flat();
      return {
        supported: true,
        records: records.length,
        bytes: records.reduce((total, record) => total + (Number(record.size) || 0), 0),
      };
    } catch {
      return { supported: true, records: 0, bytes: 0 };
    }
  }

  root.ISTGAHYAB_OFFLINE_DATA = Object.freeze({
    DB_NAME, DB_VERSION, STORE_NAMES, getPolicy, isSupported, read, write, clear, getStats,
  });
}(typeof window === "undefined" ? globalThis : window));
