import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { store, useUserData } from './store/useStore';

/** URL 쿼리를 화면 상태로 사용(뒤로 가기 시 조건 유지) */
export function useQueryState() {
  const [sp, setSp] = useSearchParams();
  const get = useCallback((k: string) => sp.get(k), [sp]);
  const set = useCallback(
    (patch: Record<string, string | null | undefined>, replace = true) => {
      setSp((prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch)) (v === null || v === undefined || v === '' ? next.delete(k) : next.set(k, v));
        return next;
      }, { replace });
    },
    [setSp],
  );
  return { get, set, sp };
}

export const qs = (o: Record<string, string | null | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : '';
};

export function useOwned() {
  const { inventory } = useUserData();
  return (pid: string) => inventory.some((i) => i.productId === pid);
}

export function addToInventory(productId: string, brandName: string, registrationNo: string | null) {
  return store.addInventory({ productId, brandName, registrationNo, memo: '' });
}
