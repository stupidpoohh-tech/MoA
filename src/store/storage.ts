// 기기 내 저장소(localStorage). 접근은 이 모듈로만 한다 — 추후 서버 동기화 시 교체 지점.
import { emptyPrefs, type InventoryItem, type Preferences, type SprayRecord, type UserData } from './types';

const KEY = 'farmmoa:v1';

export const newId = (prefix: string) =>
  `${prefix}_${typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`}`;

function load(): UserData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && d.schemaVersion === 1) return { schemaVersion: 1, inventory: d.inventory ?? [], records: d.records ?? [], prefs: { ...emptyPrefs(), ...(d.prefs ?? {}) } };
    }
  } catch { /* 손상된 데이터는 무시하고 빈 상태로 시작 */ }
  return { schemaVersion: 1, inventory: [], records: [], prefs: emptyPrefs() };
}

let state: UserData = load();
const listeners = new Set<() => void>();
let storageOk = true;

function commit(next: UserData) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); storageOk = true; } catch { storageOk = false; }
  listeners.forEach((l) => l());
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => { if (e.key === KEY) { state = load(); listeners.forEach((l) => l()); } });
}

export const store = {
  subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); },
  get: () => state,
  isPersistent: () => storageOk,

  addInventory(item: Omit<InventoryItem, 'id' | 'addedAt'>) {
    if (state.inventory.some((i) => i.productId === item.productId)) return null;
    const created: InventoryItem = { ...item, id: newId('inv'), addedAt: new Date().toISOString() };
    commit({ ...state, inventory: [created, ...state.inventory] });
    return created;
  },
  updateInventory(id: string, patch: Partial<Pick<InventoryItem, 'memo'>>) {
    commit({ ...state, inventory: state.inventory.map((i) => (i.id === id ? { ...i, ...patch } : i)) });
  },
  removeInventory(id: string) { commit({ ...state, inventory: state.inventory.filter((i) => i.id !== id) }); },

  addRecord(r: Omit<SprayRecord, 'id' | 'createdAt' | 'updatedAt'>) {
    const now = new Date().toISOString();
    const created: SprayRecord = { ...r, id: newId('rec'), createdAt: now, updatedAt: now };
    const fields = r.field.trim() && !state.prefs.fields.includes(r.field.trim()) ? [r.field.trim(), ...state.prefs.fields].slice(0, 20) : state.prefs.fields;
    commit({ ...state, records: [...state.records, created], prefs: { ...state.prefs, fields } });
    return created;
  },
  updateRecord(id: string, patch: Partial<SprayRecord>) {
    commit({ ...state, records: state.records.map((r) => (r.id === id ? { ...r, ...patch, id, updatedAt: new Date().toISOString() } : r)) });
  },
  removeRecord(id: string) { commit({ ...state, records: state.records.filter((r) => r.id !== id) }); },

  setPrefs(patch: Partial<Preferences>) { commit({ ...state, prefs: { ...state.prefs, ...patch } }); },
  pushQuery(q: string) {
    const t = q.trim();
    if (!t) return;
    commit({ ...state, prefs: { ...state.prefs, recentQueries: [t, ...state.prefs.recentQueries.filter((x) => x !== t)].slice(0, 8) } });
  },

  /** 백업 병합: 기존 항목은 덮어쓰지 않는다 */
  merge(incoming: Pick<UserData, 'inventory' | 'records'>) {
    const invIds = new Set(state.inventory.map((i) => i.id));
    const invProducts = new Set(state.inventory.map((i) => i.productId));
    const recIds = new Set(state.records.map((r) => r.id));
    const addInv = incoming.inventory.filter((i) => !invIds.has(i.id) && !invProducts.has(i.productId));
    const addRec = incoming.records.filter((r) => !recIds.has(r.id));
    commit({ ...state, inventory: [...state.inventory, ...addInv], records: [...state.records, ...addRec] });
    return { inventoryAdded: addInv.length, inventorySkipped: incoming.inventory.length - addInv.length, recordsAdded: addRec.length, recordsSkipped: incoming.records.length - addRec.length };
  },
  /** 테스트·초기화용 */
  reset() { commit({ schemaVersion: 1, inventory: [], records: [], prefs: emptyPrefs() }); },
};
