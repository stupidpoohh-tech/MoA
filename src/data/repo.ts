// 데이터 접근 계층. UI는 이 모듈만 통해 농약 DB를 읽는다.
// 추후 서버 API로 바꿀 때 이 파일의 구현만 교체하면 된다.
import raw from './db.json';
import type { Db, MoaGroup, Product, Registration, Target } from './types';

export const db = raw as unknown as Db;

const productById = new Map(db.products.map((p) => [p.id, p]));
const groupById = new Map(db.moaGroups.map((g) => [g.id, g]));

export const getProduct = (id: string | null | undefined): Product | undefined => (id ? productById.get(id) : undefined);
export const getGroup = (id: string | null | undefined): MoaGroup | undefined => (id ? groupById.get(id) : undefined);
export const groupOf = (p: Product | undefined): MoaGroup | undefined => getGroup(p?.moaGroupId);
export const areaName = (areaId: string) => db.areas[areaId]?.name ?? '작용 영역 확인 필요';
export const areaEasy = (areaId: string) => db.areas[areaId]?.easy ?? '';

export const crops = () => db.crops;
export const targetsOf = (crop: string): Target[] => db.targets.filter((t) => t.crop === crop);
export const findTarget = (crop: string, target: string) => db.targets.find((t) => t.crop === crop && t.name === target);

export const registrationsOf = (productId: string): Registration[] => db.registrations.filter((r) => r.productId === productId);
export const registrationFor = (productId: string, crop?: string | null, target?: string | null): Registration | undefined =>
  db.registrations.find((r) => r.productId === productId && (!crop || r.crop === crop) && (!target || r.target === target));

/** 작물·방제대상이 정확히 일치하는 등록정보만 반환 */
export function registrationsFor(crop: string, target: string): { product: Product; reg: Registration }[] {
  return db.registrations
    .filter((r) => r.crop === crop && r.target === target)
    .map((reg) => ({ reg, product: productById.get(reg.productId)! }))
    .filter((x) => x.product);
}

export const productsOfGroup = (gid: string): Product[] => (groupById.get(gid)?.productIds ?? []).map((id) => productById.get(id)!).filter(Boolean);
export const allProducts = () => db.products;
export const cropMedia = (crop: string) => db.media.crops[crop];
export const targetMedia = (target: string) => db.media.targets[target];
export const diagramOf = (gid: string) => db.media.moaDiagrams[gid];

export const systemLabel: Record<string, string> = { FRAC: '살균제(FRAC)', IRAC: '살충제(IRAC)', HRAC: '제초제(HRAC)' };
export const useLabel = (use: string) => (use ? `${use}제` : '용도 미기재');
