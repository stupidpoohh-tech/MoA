// 작용기작 비교 로직 — 분류체계별 규칙을 분리해 둔다.
// 코드 문자열이 다르다는 이유만으로 '다른 그룹'으로 판정하지 않는다.
import type { MoaGroup, Product } from '../data/types';

export type Relation = 'different' | 'same' | 'check';
export interface MoaComparison {
  relation: Relation;
  /** 화면 상단에 보여줄 한 줄 요약 */
  headline: string;
  /** 판단 근거(사람이 읽는 문장) */
  reasons: string[];
  /** 공식 자료 대조 여부 */
  verified: boolean;
}

type GroupLookup = (id: string | null | undefined) => MoaGroup | undefined;

const intlMain = (system: string, code: string | null) => {
  if (!code) return null;
  if (system === 'IRAC') return (code.match(/^\d+/) || [code])[0];
  return code; // FRAC/HRAC: 국제 코드 자체가 저항성 그룹 단위
};
const domesticMain = (system: string, code: string) => (system === 'IRAC' ? (code.match(/^\d+/) || [code])[0] : code);

export function compareMoa(a: Product, b: Product, lookup: GroupLookup): MoaComparison {
  const ga = lookup(a.moaGroupId);
  const gb = lookup(b.moaGroupId);
  const reasons: string[] = [];
  const verified = ga?.verification.status === 'verified' && gb?.verification.status === 'verified';

  if (a.id === b.id) return { relation: 'same', headline: '같은 농약입니다.', reasons: ['동일 제품(등록번호 기준)입니다.'], verified };

  if (!ga || !gb || !a.system || !b.system) {
    return { relation: 'check', headline: '작용기작을 비교할 정보가 부족합니다.', reasons: ['한쪽 이상의 작용기작 코드가 DB에 없습니다.'], verified: false };
  }
  if (a.system !== b.system) {
    return {
      relation: 'check',
      headline: '용도가 달라 작용기작을 직접 비교하지 않습니다.',
      reasons: [`${a.brandName}은(는) ${a.system}, ${b.brandName}은(는) ${b.system} 분류입니다. 서로 다른 분류체계의 코드는 비교 대상이 아닙니다.`],
      verified,
    };
  }
  if (ga.verification.status === 'mismatch' || gb.verification.status === 'mismatch') {
    return { relation: 'check', headline: '작용기작 비교 확인이 필요합니다.', reasons: ['공식 자료 대조에서 불일치로 기록된 그룹이 포함되어 있습니다.'], verified: false };
  }

  const sys = a.system;
  const ia = a.mapping.internationalCode;
  const ib = b.mapping.internationalCode;

  // 1) 국내 코드가 같으면 같은 그룹
  if (a.domesticCode === b.domesticCode) {
    reasons.push(`국내 코드가 둘 다 '${a.domesticCode}'입니다.`);
    if (ia && ib && ia !== ib) reasons.push(`국제 코드는 ${ia} / ${ib}로 표기되지만, 국내 코드 기준으로 같은 작용기작 그룹으로 봅니다.`);
    return { relation: 'same', headline: '두 농약은 작용기작 그룹이 같습니다.', reasons, verified };
  }

  // 2) 국내 코드가 다르지만 국제 코드 확인이 안 되면 판단 보류
  if (!ia || !ib || a.mapping.status !== 'linked' || b.mapping.status !== 'linked') {
    return {
      relation: 'check',
      headline: '작용기작 비교 확인이 필요합니다.',
      reasons: [`국내 코드는 '${a.domesticCode}' / '${b.domesticCode}'로 다르지만, 국제 코드 연결이 확인되지 않았습니다.`],
      verified: false,
    };
  }

  // 3) 국내 코드는 다른데 국제 코드가 같으면 자료 불일치 → 확인 필요
  if (ia === ib) {
    return { relation: 'check', headline: '작용기작 비교 확인이 필요합니다.', reasons: [`국내 코드는 다르지만 국제 코드가 둘 다 ${ia}로 기재되어 있어 자료 확인이 필요합니다.`], verified: false };
  }

  // 4) IRAC 하위 그룹(4a/4c 등): 같은 주 그룹이면 확인 필요
  if (sys === 'IRAC' && (intlMain(sys, ia) === intlMain(sys, ib) || domesticMain(sys, a.domesticCode) === domesticMain(sys, b.domesticCode))) {
    return {
      relation: 'check',
      headline: '같은 주 그룹 안의 하위 그룹입니다.',
      reasons: [`IRAC 그룹 ${intlMain(sys, ia)} 안의 서로 다른 하위 그룹(${ia} / ${ib})입니다. 같은 표적에 작용하므로 다른 그룹 약제가 없을 때만 고려하도록 안내됩니다.`],
      verified,
    };
  }

  reasons.push(`국내 코드 '${a.domesticCode}' / '${b.domesticCode}', 국제 코드 ${ia} / ${ib}로 서로 다릅니다.`);
  if (ga.area === gb.area && ga.area !== 'unknown') reasons.push('상위 작용 영역은 같지만 작용기작 그룹은 다릅니다.');
  return { relation: 'different', headline: '두 농약의 작용기작 그룹이 다릅니다.', reasons, verified };
}

export const relationLabel: Record<Relation, string> = {
  different: '지난번과 다른 작용기작',
  same: '지난번과 같은 작용기작',
  check: '작용기작 비교 확인 필요',
};

export const CROSS_RESISTANCE_NOTE =
  '같은 그룹이라도 변이 형태에 따라 교차저항성이 없을 수 있고, 다른 그룹이라도 체내·체외 대사 저항성 등으로 교차저항성이 나타날 수 있습니다. 작용기작 그룹은 판단을 돕는 참고 정보이며 방제 효과나 안전한 사용을 보장하지 않습니다.';

export const VERIFY_NOTE = '작용기작 코드는 조사자가 기록한 값이며, IRAC·FRAC·HRAC 공식 원본과의 대조가 끝나지 않았습니다.';
