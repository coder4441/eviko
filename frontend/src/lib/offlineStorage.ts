/**
 * EVIKO POS — Offline IndexedDB Storage Moduli
 *
 * Internet bo'lmaganda yoki zaiflashganda:
 * 1. Master ma'lumotlarni (menyu, stollar, xodimlar, printerlar) keshdan oladi.
 * 2. Qilingan savdo va cheklarni 'offline_orders' navbatiga xavfsiz saqlaydi.
 * 3. Internet qaytishi bilan avtomatik serverga sinxronizatsiya qiladi.
 */

const DB_NAME = "eviko_pos_offline_db";
const DB_VERSION = 1;

export interface OfflineOrder {
    id: string;                     // Unikal offline ID: OFF-1718000000-XYZ
    tenantId?: string;
    createdAt: string;              // ISO sana
    tableId?: string | null;
    tableName?: string | null;
    waiterName?: string | null;
    items: Array<{
        id: string;
        name: string;
        price: number;
        qty: number;
        isSaboy?: boolean;
        printerIp?: string;
        printerPort?: number;
        modifiers?: string;
    }>;
    paymentMethod: string;          // "cash" | "card" | "mixed"
    payments?: Array<{ method: string; amount: number }>;
    total: number;
    serviceFee?: number;
    customerId?: string | null;
    extraFeeAmount?: number;
    dailyOrderNumber?: number;
    status: "pending" | "synced" | "failed";
    syncedAt?: string | null;
    retryCount?: number;
    error?: string | null;
}

function openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        if (typeof window === "undefined" || !window.indexedDB) {
            return reject(new Error("IndexedDB ushbu muhitda mavjud emas"));
        }

        const request = window.indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const db = (event.target as IDBOpenDBRequest).result;

            // 1. Master ma'lumotlar keshi
            if (!db.objectStoreNames.contains("master_cache")) {
                db.createObjectStore("master_cache", { keyPath: "key" });
            }

            // 2. Offline buyurtmalar navbati
            if (!db.objectStoreNames.contains("offline_orders")) {
                const orderStore = db.createObjectStore("offline_orders", { keyPath: "id" });
                orderStore.createIndex("status", "status", { unique: false });
                orderStore.createIndex("createdAt", "createdAt", { unique: false });
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// ─────────────────────────────────────────────────────────────────────────────
// Master Ma'lumotlarni Keshga Yozish va O'qish (Menyu, Stollar, Xodimlar va b.)
// ─────────────────────────────────────────────────────────────────────────────

export async function saveMasterCache<T>(key: string, data: T): Promise<void> {
    try {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction("master_cache", "readwrite");
            const store = tx.objectStore("master_cache");
            const entry = {
                key,
                data,
                updatedAt: Date.now(),
            };
            const req = store.put(entry);
            req.onsuccess = () => resolve();
            req.onerror = () => reject(req.error);
        });
    } catch (e) {
        console.warn("[offlineStorage] saveMasterCache xatolik:", key, e);
    }
}

export async function getMasterCache<T>(key: string): Promise<T | null> {
    try {
        const db = await openDB();
        return new Promise((resolve) => {
            const tx = db.transaction("master_cache", "readonly");
            const store = tx.objectStore("master_cache");
            const req = store.get(key);
            req.onsuccess = () => {
                if (req.result && req.result.data) {
                    resolve(req.result.data as T);
                } else {
                    resolve(null);
                }
            };
            req.onerror = () => resolve(null);
        });
    } catch (e) {
        console.warn("[offlineStorage] getMasterCache xatolik:", key, e);
        return null;
    }
}

export async function removeMasterCache(key: string): Promise<void> {
    try {
        const db = await openDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction("master_cache", "readwrite");
            const store = tx.objectStore("master_cache");
            const req = store.delete(key);
            req.onsuccess = () => resolve();
            req.onerror = () => reject(req.error);
        });
    } catch (e) {
        console.warn("[offlineStorage] removeMasterCache xatolik:", key, e);
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// Offline Buyurtmalar Navbati (Queue)
// ─────────────────────────────────────────────────────────────────────────────

export async function addOfflineOrder(order: Omit<OfflineOrder, "id" | "createdAt" | "status"> & { id?: string }): Promise<OfflineOrder> {
    const db = await openDB();
    const id = order.id || `OFF-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    const fullOrder: OfflineOrder = {
        ...order,
        id,
        createdAt: new Date().toISOString(),
        status: "pending",
        retryCount: 0,
    };

    return new Promise((resolve, reject) => {
        const tx = db.transaction("offline_orders", "readwrite");
        const store = tx.objectStore("offline_orders");
        const req = store.add(fullOrder);
        req.onsuccess = () => resolve(fullOrder);
        req.onerror = () => reject(req.error);
    });
}

export async function getPendingOfflineOrders(): Promise<OfflineOrder[]> {
    try {
        const db = await openDB();
        return new Promise((resolve) => {
            const tx = db.transaction("offline_orders", "readonly");
            const store = tx.objectStore("offline_orders");
            const index = store.index("status");
            const req = index.getAll("pending");
            req.onsuccess = () => resolve(req.result || []);
            req.onerror = () => resolve([]);
        });
    } catch {
        return [];
    }
}

export async function getPendingOrdersCount(): Promise<number> {
    try {
        const db = await openDB();
        return new Promise((resolve) => {
            const tx = db.transaction("offline_orders", "readonly");
            const store = tx.objectStore("offline_orders");
            const index = store.index("status");
            const req = index.count("pending");
            req.onsuccess = () => resolve(req.result || 0);
            req.onerror = () => resolve(0);
        });
    } catch {
        return 0;
    }
}

export async function markOfflineOrdersSynced(ids: string[]): Promise<void> {
    if (!ids || ids.length === 0) return;
    try {
        const db = await openDB();
        const tx = db.transaction("offline_orders", "readwrite");
        const store = tx.objectStore("offline_orders");

        for (const id of ids) {
            const req = store.get(id);
            req.onsuccess = () => {
                if (req.result) {
                    const updated = {
                        ...req.result,
                        status: "synced",
                        syncedAt: new Date().toISOString(),
                    };
                    store.put(updated);
                }
            };
        }

        return new Promise((resolve, reject) => {
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    } catch (e) {
        console.warn("[offlineStorage] markOfflineOrdersSynced xatolik:", e);
    }
}

export async function clearSyncedOfflineOrders(): Promise<void> {
    try {
        const db = await openDB();
        return new Promise((resolve) => {
            const tx = db.transaction("offline_orders", "readwrite");
            const store = tx.objectStore("offline_orders");
            const index = store.index("status");
            const req = index.getAllKeys("synced");

            req.onsuccess = () => {
                const keys = req.result || [];
                for (const key of keys) {
                    store.delete(key);
                }
            };
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
        });
    } catch (e) {
        console.warn("[offlineStorage] clearSyncedOfflineOrders xatolik:", e);
    }
}
