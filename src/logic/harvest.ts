// 수확 예정일 기준 '수확 전 사용일수' 조건 확인.
// 일수 조건만 비교하며, 사용 가능·안전 여부를 판정하지 않는다.
import type { Registration } from '../data/types';
import { addDays, diffDays } from './dates';

export type HarvestStatus = 'ok' | 'no' | 'check';
export interface HarvestResult {
  status: HarvestStatus;
  daysLeft: number;
  preHarvestDays: number | null;
  /** 일수 조건을 충족하는 마지막 살포일 */
  lastDate: string | null;
  /** 여유(+) 또는 부족(-) 일수 */
  margin: number | null;
  message: string;
}

export function daysUntil(harvestISO: string, todayISO: string) {
  return diffDays(todayISO, harvestISO);
}

/** 오늘 살포한다는 가정으로 비교 */
export function evaluateHarvest(reg: Pick<Registration, 'usageLimit'>, harvestISO: string, todayISO: string): HarvestResult {
  const daysLeft = daysUntil(harvestISO, todayISO);
  const phd = reg.usageLimit.preHarvestDays;
  if (phd === null || reg.usageLimit.status === 'unparsed' || reg.usageLimit.status === 'missing') {
    return { status: 'check', daysLeft, preHarvestDays: phd, lastDate: null, margin: null, message: `사용시기 원문: ${reg.usageLimit.original || '기재 없음'} — 라벨을 직접 확인해 주세요.` };
  }
  const lastDate = addDays(harvestISO, -phd);
  const margin = daysLeft - phd;
  if (margin >= 0) {
    return { status: 'ok', daysLeft, preHarvestDays: phd, lastDate, margin, message: margin === 0 ? '오늘이 일수 조건의 마지막 날입니다.' : `일수 조건까지 ${margin}일 여유가 있습니다.` };
  }
  return { status: 'no', daysLeft, preHarvestDays: phd, lastDate, margin, message: `수확 ${phd}일 전까지 사용하는 약이라 ${-margin}일이 부족합니다.` };
}

export const harvestLabel: Record<HarvestStatus, string> = { ok: '수확 전 사용일수 조건 충족', no: '수확 전 사용일수 조건 미충족', check: '추가 확인 필요' };
export const harvestShort: Record<HarvestStatus, string> = { ok: '일수 조건 충족', no: '일수 조건 미충족', check: '추가 확인 필요' };

export function validateHarvestDate(harvestISO: string, todayISO: string): string | null {
  const d = daysUntil(harvestISO, todayISO);
  if (Number.isNaN(d)) return '날짜 형식이 올바르지 않습니다.';
  if (d < 0) return '수확 예정일이 오늘보다 이전입니다. 날짜를 다시 선택해 주세요.';
  if (d > 730) return '수확 예정일이 2년 이상 남았습니다. 날짜를 다시 확인해 주세요.';
  return null;
}
