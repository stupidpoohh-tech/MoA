// 사용자 데이터 JSON 백업 — 내보내기 형식과 가져오기 검증
import type { InventoryItem, SprayRecord, UserData } from './types';

export const BACKUP_APP = 'farm-moa';

export function makeBackup(d: UserData) {
  return { app: BACKUP_APP, schemaVersion: 1, exportedAt: new Date().toISOString(), inventory: d.inventory, records: d.records };
}

const isStr = (v: unknown): v is string => typeof v === 'string';
const isDate = (v: unknown) => isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);

export type BackupCheck =
  | { ok: true; inventory: InventoryItem[]; records: SprayRecord[]; skipped: number }
  | { ok: false; error: string };

export function validateBackup(json: unknown): BackupCheck {
  if (!json || typeof json !== 'object') return { ok: false, error: 'JSON 형식이 아닙니다.' };
  const o = json as Record<string, unknown>;
  if (o.app !== BACKUP_APP) return { ok: false, error: '팜모아 백업 파일이 아닙니다.' };
  if (o.schemaVersion !== 1) return { ok: false, error: `지원하지 않는 백업 버전입니다(${String(o.schemaVersion)}).` };
  if (!Array.isArray(o.inventory) || !Array.isArray(o.records)) return { ok: false, error: '보유 농약 또는 방제 기록 항목이 없습니다.' };
  let skipped = 0;
  const inventory: InventoryItem[] = [];
  for (const i of o.inventory as Record<string, unknown>[]) {
    if (i && isStr(i.id) && isStr(i.productId) && isStr(i.brandName)) {
      inventory.push({ id: i.id, productId: i.productId, brandName: i.brandName, registrationNo: isStr(i.registrationNo) ? i.registrationNo : null, memo: isStr(i.memo) ? i.memo : '', addedAt: isStr(i.addedAt) ? i.addedAt : new Date().toISOString() });
    } else skipped++;
  }
  const records: SprayRecord[] = [];
  for (const r of o.records as Record<string, unknown>[]) {
    if (r && isStr(r.id) && isDate(r.date) && isStr(r.productId) && isStr(r.crop) && isStr(r.brandName)) {
      const now = new Date().toISOString();
      records.push({
        id: r.id, date: r.date as string, crop: r.crop, field: isStr(r.field) ? r.field : '', target: isStr(r.target) ? r.target : '', productId: r.productId,
        brandName: r.brandName, registrationNo: isStr(r.registrationNo) ? r.registrationNo : null, season: isStr(r.season) ? r.season : '', memo: isStr(r.memo) ? r.memo : '',
        createdAt: isStr(r.createdAt) ? r.createdAt : now, updatedAt: isStr(r.updatedAt) ? r.updatedAt : now,
      });
    } else skipped++;
  }
  return { ok: true, inventory, records, skipped };
}
