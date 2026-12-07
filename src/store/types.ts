// 사용자 데이터(기기 내 저장) 타입. 제품은 등록번호 기반 productId와 상표명 스냅숏을 함께 저장해
// DB가 바뀌어도 기록을 식별할 수 있게 한다.

export interface InventoryItem {
  id: string;
  productId: string;
  brandName: string;
  registrationNo: string | null;
  memo: string;
  addedAt: string;
}

export interface SprayRecord {
  id: string;
  date: string; // YYYY-MM-DD
  crop: string;
  field: string; // 재배 구역·필지
  target: string;
  productId: string;
  brandName: string;
  registrationNo: string | null;
  season: string;
  memo: string;
  createdAt: string;
  updatedAt: string;
}

export interface Preferences {
  lastCrop: string | null;
  lastTarget: string | null;
  harvestDate: string | null;
  recentQueries: string[];
  fields: string[];
  seenIntro: boolean;
}

export interface UserData {
  schemaVersion: 1;
  inventory: InventoryItem[];
  records: SprayRecord[];
  prefs: Preferences;
}

export const emptyPrefs = (): Preferences => ({ lastCrop: null, lastTarget: null, harvestDate: null, recentQueries: [], fields: [], seenIntro: false });
