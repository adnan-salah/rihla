// Saves things on this device (IndexedDB). One small key-value store per database name.
// shortcut: a whole profile is saved as one record after every answer. Fine for a few thousand
// items; split into one record per item if saving ever becomes slow.
export function makeStore(name) {
  const open = () => new Promise((res, rej) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('profiles');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  const run = async (mode, fn) => {
    const db = await open();
    return new Promise((res, rej) => {
      const q = fn(db.transaction('profiles', mode).objectStore('profiles'));
      q.onsuccess = () => res(q.result);
      q.onerror = () => rej(q.error);
    });
  };
  return {
    load: (key) => run('readonly', (s) => s.get(key)),
    save: (key, value) => run('readwrite', (s) => s.put(value, key)),
    remove: (key) => run('readwrite', (s) => s.delete(key)),
    list: () => run('readonly', (s) => s.getAllKeys()),
  };
}
export const { load, save, remove, list } = makeStore('rihla');
/** Read-aloud recordings waiting for a grown-up to listen. Kept apart from progress, and not part of backups. */
export const readings = makeStore('rihla-readings');
