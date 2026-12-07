// 방제 기록 분석 — 기록된 정보만으로 안내한다(저항성 진단 아님).
import type { SprayRecord } from '../store/types';

export interface RepeatNotice { recordId: string; previousId: string; groupId: string; streak: number }

/**
 * 같은 작물·재배 구역의 기록을 날짜순으로 보고,
 * 직전 기록과 작용기작 그룹이 같으면 연속 사용 안내를 만든다.
 */
export function findRepeats(records: SprayRecord[], groupOfProduct: (pid: string) => string | null | undefined): Map<string, RepeatNotice> {
  const byPlot = new Map<string, SprayRecord[]>();
  for (const r of records) {
    const k = `${r.crop}|${(r.field || '').trim()}`;
    if (!byPlot.has(k)) byPlot.set(k, []);
    byPlot.get(k)!.push(r);
  }
  const out = new Map<string, RepeatNotice>();
  for (const list of byPlot.values()) {
    list.sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
    let streak = 1;
    for (let i = 1; i < list.length; i++) {
      const g = groupOfProduct(list[i].productId);
      const pg = groupOfProduct(list[i - 1].productId);
      if (g && pg && g === pg) {
        streak++;
        out.set(list[i].id, { recordId: list[i].id, previousId: list[i - 1].id, groupId: g, streak });
      } else streak = 1;
    }
  }
  return out;
}

/** 같은 작물·시즌에서 제품별 기록 횟수 */
export function countUses(records: SprayRecord[], productId: string, crop: string, season?: string) {
  return records.filter((r) => r.productId === productId && r.crop === crop && (!season || r.season === season)).length;
}

export const defaultSeason = (iso: string) => `${iso.slice(0, 4)}년`;
