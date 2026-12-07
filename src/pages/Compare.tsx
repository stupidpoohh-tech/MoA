import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, CircleHelp, Plus, Repeat, X } from 'lucide-react';
import { areaName, getGroup, getProduct, groupOf, registrationsOf } from '../data/repo';
import type { Product, Registration } from '../data/types';
import { compareMoa, CROSS_RESISTANCE_NOTE } from '../logic/moa';
import { norm, josa } from '../logic/text';
import { MoaBadge, VerificationTag } from '../components/moa';
import { ProductPicker } from '../components/ProductPicker';
import { FilterChip, Section, TopBar, WarningNotice } from '../components/ui';
import { useQueryState } from '../hooks';
import { SourceText } from './ProductDetail';

type Row = { label: string; a: ReactNode; b: ReactNode; same: boolean | null; long?: boolean };

const flat = (t: Product['features']) => t.sections.flatMap((s) => s.items).join(' ');

export default function Compare() {
  const { get, set } = useQueryState();
  const a = getProduct(get('a'));
  const b = getProduct(get('b'));
  const [picking, setPicking] = useState<'a' | 'b' | null>(() => { const k = get('pick'); return k === 'a' || k === 'b' ? k : null; });

  // 비교 기준 작물·방제대상: 두 제품 등록정보의 합집합
  const regsA = a ? registrationsOf(a.id) : [];
  const regsB = b ? registrationsOf(b.id) : [];
  const ctxs = [...new Map([...regsA, ...regsB].map((r) => [`${r.crop}|${r.target}`, { crop: r.crop, target: r.target }])).values()];
  // 두 제품 모두 등록된 작물·방제대상을 우선 기준으로 삼는다
  const both = ctxs.find((c) => regsA.some((r) => r.crop === c.crop && r.target === c.target) && regsB.some((r) => r.crop === c.crop && r.target === c.target));
  const crop = get('crop') ?? (both ?? ctxs[0])?.crop ?? null;
  const target = get('target') ?? (both ?? ctxs[0])?.target ?? null;
  const ra = regsA.find((r) => r.crop === crop && r.target === target);
  const rb = regsB.find((r) => r.crop === crop && r.target === target);

  const cmp = a && b ? compareMoa(a, b, getGroup) : null;
  const regCell = (r: Registration | undefined, f: (r: Registration) => ReactNode) => (r ? f(r) : <span className="muted">이 작물·대상 등록정보 없음</span>);
  const eq = (x: unknown, y: unknown) => (x == null || y == null ? null : norm(String(x)) === norm(String(y)));

  const rows: Row[] = a && b ? [
    { label: '작용기작 그룹', a: <MoaBadge product={a} />, b: <MoaBadge product={b} />, same: cmp?.relation === 'same' },
    { label: '작용기작', a: a.moaName, b: b.moaName, same: eq(a.moaName, b.moaName) },
    { label: '작용 영역', a: areaName(groupOf(a)?.area ?? 'unknown'), b: areaName(groupOf(b)?.area ?? 'unknown'), same: eq(groupOf(a)?.area, groupOf(b)?.area) },
    { label: '작용점', a: a.siteOfAction, b: b.siteOfAction, same: eq(a.siteOfAction, b.siteOfAction) },
    { label: '국내 코드', a: a.domesticCode, b: b.domesticCode, same: eq(a.domesticCode, b.domesticCode) },
    { label: '국제 코드', a: a.mapping.internationalCode ?? '미확인', b: b.mapping.internationalCode ?? '미확인', same: eq(a.mapping.internationalCode, b.mapping.internationalCode) },
    { label: '수확 며칠 전까지', a: regCell(ra, (r) => (r.usageLimit.preHarvestDays != null ? `${r.usageLimit.preHarvestDays}일 전` : '추가 확인 필요')), b: regCell(rb, (r) => (r.usageLimit.preHarvestDays != null ? `${r.usageLimit.preHarvestDays}일 전` : '추가 확인 필요')), same: eq(ra?.usageLimit.preHarvestDays, rb?.usageLimit.preHarvestDays) },
    { label: '최대 사용 횟수', a: regCell(ra, (r) => (r.usageLimit.maxApplications != null ? `${r.usageLimit.maxApplications}회` : '추가 확인 필요')), b: regCell(rb, (r) => (r.usageLimit.maxApplications != null ? `${r.usageLimit.maxApplications}회` : '추가 확인 필요')), same: eq(ra?.usageLimit.maxApplications, rb?.usageLimit.maxApplications) },
    { label: '희석배수', a: regCell(ra, (r) => r.dilution.original), b: regCell(rb, (r) => r.dilution.original), same: eq(ra?.dilution.original, rb?.dilution.original) },
    { label: '물 20L당 약량', a: regCell(ra, (r) => r.dosePer20L.original), b: regCell(rb, (r) => r.dosePer20L.original), same: eq(ra?.dosePer20L.original, rb?.dosePer20L.original) },
    { label: '사용적기·방법', a: regCell(ra, (r) => r.timingMethod), b: regCell(rb, (r) => r.timingMethod), same: eq(ra?.timingMethod, rb?.timingMethod) },
    { label: '유효성분', a: a.activeIngredient, b: b.activeIngredient, same: eq(a.activeIngredientKey, b.activeIngredientKey) },
    { label: '유효성분 함량', a: a.content.display, b: b.content.display, same: eq(a.content.pct, b.content.pct) },
    { label: '품목명', a: a.itemName, b: b.itemName, same: eq(a.itemName, b.itemName) },
    { label: '제형', a: a.formulation, b: b.formulation, same: eq(a.formulation, b.formulation) },
    { label: '회사', a: a.company, b: b.company, same: eq(a.company, b.company) },
    { label: '적용 작물', a: [...new Set(regsA.map((r) => r.crop))].join(', '), b: [...new Set(regsB.map((r) => r.crop))].join(', '), same: null },
    { label: '적용 방제대상', a: regsA.map((r) => r.target).join(', '), b: regsB.map((r) => r.target).join(', '), same: null },
    { label: '인축독성', a: a.toxicityHuman, b: b.toxicityHuman, same: eq(a.toxicityHuman, b.toxicityHuman) },
    { label: '어독성', a: a.toxicityFish, b: b.toxicityFish, same: eq(a.toxicityFish, b.toxicityFish) },
    { label: '약제 특징', a: <SourceText t={a.features} empty="미기재" />, b: <SourceText t={b.features} empty="미기재" />, same: eq(flat(a.features), flat(b.features)), long: true },
    { label: '주의사항', a: <SourceText t={a.cautions} empty="미기재" />, b: <SourceText t={b.cautions} empty="미기재" />, same: eq(flat(a.cautions), flat(b.cautions)), long: true },
  ] : [];
  const diffCount = rows.filter((r) => r.same === false).length;

  const Head = ({ p, side }: { p?: Product; side: 'a' | 'b' }) =>
    p ? (
      <div className="cmp-head">
        <button className="icon-btn x" aria-label={`${p.brandName} 빼기`} onClick={() => set({ [side]: null })}><X size={20} /></button>
        <Link to={`/product/${encodeURIComponent(p.id)}`} style={{ textDecoration: 'none' }}><div className="nm">{p.brandName}</div></Link>
        <div className="small muted" style={{ margin: '2px 0 8px' }}>{p.itemName}</div>
        <MoaBadge product={p} />
      </div>
    ) : (
      <button className="cmp-head" onClick={() => setPicking(side)} style={{ display: 'grid', placeItems: 'center', borderStyle: 'dashed', color: 'var(--primary)', fontWeight: 800, fontSize: 17 }}>
        <span style={{ display: 'grid', justifyItems: 'center', gap: 6 }}><Plus size={28} />농약 고르기</span>
      </button>
    );

  const Summary = () => {
    if (!cmp) return null;
    const Ic = cmp.relation === 'same' ? Repeat : cmp.relation === 'different' ? CircleCheck : CircleHelp;
    const tone = cmp.relation === 'check' ? 'warn' : cmp.relation === 'different' ? 'green' : 'info';
    return (
      <div className={`notice ${tone}`} style={{ display: 'grid', gap: 6 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><Ic size={22} /><b style={{ fontSize: 19 }}>{cmp.headline}</b></div>
        <div className="small">{cmp.reasons.join(' ')}</div>
        <div className="small">비교 항목 중 <b>{diffCount}개</b>가 다릅니다.</div>
      </div>
    );
  };

  return (
    <>
      <TopBar title="농약 두 개 비교하기" />
      <div className="page" style={{ paddingTop: 16 }}>
        <div className="cmp-heads"><Head p={a} side="a" /><Head p={b} side="b" /></div>

        {a && b ? (
          <>
            {ctxs.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <div className="small" style={{ fontWeight: 700, marginBottom: 8 }}>비교 기준 작물·방제대상</div>
                <div className="chips">
                  {ctxs.map((c) => <FilterChip key={`${c.crop}|${c.target}`} pressed={c.crop === crop && c.target === target} onClick={() => set({ crop: c.crop, target: c.target })}>{c.crop} · {c.target}</FilterChip>)}
                </div>
                {(!ra || !rb) && <div style={{ marginTop: 10 }}><WarningNotice tone="info">{josa(!ra ? a.brandName : b.brandName, '은/는')} {crop} · {target}에 등록정보가 없어 사용 기준 항목이 비어 있습니다.</WarningNotice></div>}
              </div>
            )}
            <div style={{ marginTop: 16 }}><Summary /></div>
            <Section title="자세히 비교">
              <div className="cmp-table">
                {rows.map((r) => (
                  <div key={r.label} className={`cmp-row ${r.same === false ? 'diff' : ''}`}>
                    <div className="lbl">{r.label}{r.same === false && <span className="tag" style={{ background: '#fff', border: '1px solid var(--border-strong)', color: 'var(--text)' }}>다름</span>}{r.same === true && <span className="xs muted">같음</span>}</div>
                    <div className={`vals ${r.long ? 'long' : ''}`}><div>{r.a || '미기재'}</div><div>{r.b || '미기재'}</div></div>
                  </div>
                ))}
              </div>
            </Section>
            <div style={{ marginTop: 16, display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><VerificationTag group={groupOf(a)} /><VerificationTag group={groupOf(b)} /></div>
              <p className="xs muted" style={{ margin: 0 }}>{CROSS_RESISTANCE_NOTE}</p>
            </div>
          </>
        ) : (
          <p className="muted" style={{ marginTop: 16 }}>비교할 농약 두 개를 골라 주세요. 상표명 검색, 포장지 촬영, 내 농약 창고, 방제 기록에서 고를 수 있습니다.</p>
        )}
      </div>
      <ProductPicker open={picking !== null} onClose={() => setPicking(null)} initialTab={get('pick') ? 'inventory' : 'search'} onPick={(id) => set({ [picking ?? 'a']: id, pick: null })}
        title={picking === 'b' ? '두 번째 농약' : '첫 번째 농약'} returnParam={picking ?? 'a'} crop={crop} target={target} excludeId={picking === 'a' ? b?.id : a?.id} />
    </>
  );
}
