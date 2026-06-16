import localforage from "localforage";

// Persist Turfwise data in the browser (IndexedDB, with automatic fallback
// to WebSQL / localStorage on older devices) via localforage. This recreates
// the exact window.storage API the app already calls, so App.jsx is unchanged.
localforage.config({ name: "turfwise", storeName: "turfwise" });

const store = {
  async get(key) {
    const value = await localforage.getItem(key);
    return value == null ? null : { key, value };
  },
  async set(key, value) {
    await localforage.setItem(key, value);
    return { key, value };
  },
  async delete(key) {
    await localforage.removeItem(key);
    return { key, deleted: true };
  },
  async list(prefix = "") {
    const keys = await localforage.keys();
    return { prefix, keys: prefix ? keys.filter((k) => k.startsWith(prefix)) : keys };
  },
};

if (typeof window !== "undefined") {
  window.storage = store;
}

export default store;
