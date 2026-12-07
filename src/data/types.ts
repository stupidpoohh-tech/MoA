// 정규화된 농약 DB 타입 (scripts/build-data.mjs 출력과 1:1)

export type MoaSystem = 'FRAC' | 'IRAC' | 'HRAC';
export type SourceRef = { sheet: string; row: number };
export type TextSections = { original: string; sections: { heading: string | null; items: string[] }[] };

export interface Product {
  id: string;
  registrationNo: string | null;
  brandName: string;
  itemName: string;
  activeIngredient: string;
  activeIngredientKey: string;
  formulation: string;
  isSingle: boolean;
  company: string;
  content: { pct: number | null; original: string; display: string };
  use: string;
  system: MoaSystem | null;
  domesticCode: string;
  siteOfAction: string;
  moaName: string;
  toxicityHuman: string;
  toxicityFish: string;
  registeredDate: string | null;
  features: TextSections;
  cautions: TextSections;
  surveyor: string;
  source: SourceRef;
  sourceRows: number[];
  mapping: {
    status: 'linked' | 'missing' | 'conflict';
    internationalCode: string | null;
    description: string | null;
    mapSiteOfAction: string | null;
    mapSystem: string | null;
    codeSame: string | null;
    source: SourceRef | null;
  };
  moaGroupId: string | null;
}

export interface Registration {
  id: string;
  productId: string;
  crop: string;
  target: string;
  targetType: '병해' | '해충' | '잡초' | '미분류';
  timingMethod: string;
  usageLimit: { original: string; preHarvestDays: number | null; maxApplications: number | null; status: 'parsed' | 'partial' | 'unparsed' | 'missing' };
  dosePer20L: { original: string; value: number | null; unit: string };
  dilution: { original: string; factor: number | null };
  usageAmount: string | null;
  source: SourceRef;
}

export type AreaId = string;

export interface MoaGroup {
  id: string;
  system: MoaSystem;
  domesticCode: string;
  internationalCodes: string[];
  names: string[];
  sitesOfAction: string[];
  descriptions: { text: string; productIds: string[] }[];
  area: AreaId;
  productIds: string[];
  color: string;
  verification: { status: 'pending' | 'verified' | 'mismatch'; checkedBy?: string | null; checkedAt?: string | null; source?: string | null; memo?: string };
  mappingComplete: boolean;
}

export interface Crop { id: string; name: string }
export interface Target { id: string; crop: string; name: string; type: Registration['targetType']; registrationIds: string[] }
export interface MediaItem { file: string; src: string; source?: string; license?: string; linkedId?: string; alt?: string; status?: "pending" | "verified"; verifiedBy?: string; author?: string; date?: string; note?: string }

export interface Db {
  meta: {
    schemaVersion: number;
    sourceFile: string;
    sourceSha256: string;
    sheets: string[];
    generatedAt: string;
    dataCheckedAt: string | null;
    dataSource: string | null;
    rowStats: { totalRowsAfterHeader: number; emptyRows: number; placeholderRows: number; dataRows: number; incompleteRows: number; excludedRows: { row: number; reason: string; filled: string[] }[] };
    counts: Record<string, number>;
  };
  areas: Record<string, { name: string; easy: string }>;
  products: Product[];
  registrations: Registration[];
  moaGroups: MoaGroup[];
  crops: Crop[];
  targets: Target[];
  mappings: unknown[];
  media: { crops: Record<string, MediaItem>; targets: Record<string, MediaItem>; moaDiagrams: Record<string, MediaItem> };
  requirements: { id: string; label: string; actual: string; ok: boolean }[];
  setChecks: { crop: string; target: string; products: number; groups: number }[];
  issues: { level: 'error' | 'warn' | 'info'; code: string; message: string; source?: SourceRef }[];
}
