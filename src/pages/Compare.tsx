import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, CircleHelp, Plus, Repeat, TriangleAlert } from 'lucide-react';
import { areaName, getGroup, getProduct, groupOf, registrationsOf } from '../data/repo';
import type { Product, Registration } from '../data/types';
import { compareMoa, CROSS_RESISTANCE_NOTE } from '../logic/moa';
import { norm } from '../logic/text';
import { BASIS, GroupChip, IntlCode, VerificationTag, gvar } from '../components/moa';
import { ProductPicker } from '../components/ProductPicker';
import { BottomSheet, FilterChip, Fold, Metric, Section, TopBar, WarningNotice } from '../components/ui';
import { qs, useQueryState } from '../hooks';
import { SourceText } from './ProductDetail';

type Row = { label: string; a: ReactNode; b: ReactNode; same: boolean | null; long?: boolean; grp: '사용기준' | '작용기작' | '성분 및 제품정보' | '독성 및 주의사항' };

const flat = (t: Product['features']) => t.sections.flatMap((s) => s.items).join(' ');

export default function Compare() {
  const { get, set } = useQueryState();
  const a = getProduct(get('a'));
  const b = getProduct(get('b'));
  const [ctxSheet, setCtxSheet] = useState(false);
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
    { grp: '작용기작', label: '작용기작 그룹', a: <GroupChip product={a} />, b: <GroupChip product={b} />, same: cmp?.relation === 'same' },
    { grp: '작용기작', label: '작용기작', a: a.moaName, b: b.moaName, same: eq(a.moaName, b.moaName) },
    { grp: '작용기작', label: '작용 영역', a: areaName(groupOf(a)?.area ?? 'unknown'), b: areaName(groupOf(b)?.area ?? 'unknown'), same: eq(groupOf(a)?.area, groupOf(b)?.area) },
    { grp: '작용기작', label: '작용점', a: a.siteOfAction, b: b.siteOfAction, same: eq(a.siteOfAction, b.siteOfAction) },
    { grp: '작용기작', label: '국내 코드', a: a.domesticCode, b: b.domesticCode, same: eq(a.domesticCode, b.domesticCode) },
    { grp: '작용기작', label: '국제 코드', a: a.mapping.internationalCode ?? '미확인', b: b.mapping.internationalCode ?? '미확인', same: eq(a.mapping.internationalCode, b.mapping.internationalCode) },
    { grp: '사용기준', label: '수확 며칠 전까지', a: regCell(ra, (r) => (r.usageLimit.preHarvestDays != null ? `${r.usageLimit.preHarvestDays}일 전` : '추가 확인 필요')), b: regCell(rb, (r) => (r.usageLimit.preHarvestDays != null ? `${r.usageLimit.preHarvestDays}일 전` : '추가 확인 필요')), same: eq(ra?.usageLimit.preHarvestDays, rb?.usageLimit.preHarvestDays) },
    { grp: '사용기준', label: '최대 사용 횟수', a: regCell(ra, (r) => (r.usageLimit.maxApplications != null ? `${r.usageLimit.maxApplications}회` : '추가 확인 필요')), b: regCell(rb, (r) => (r.usageLimit.maxApplications != null ? `${r.usageLimit.maxApplications}회` : '추가 확인 필요')), same: eq(ra?.usageLimit.maxApplications, rb?.usageLimit.maxApplications) },
    { grp: '사용기준', label: '희석배수', a: regCell(ra, (r) => r.dilution.original), b: regCell(rb, (r) => r.dilution.original), same: eq(ra?.dilution.original, rb?.dilution.original) },
    { grp: '사용기준', label: '물 20L당 약량', a: regCell(ra, (r) => r.dosePer20L.original), b: regCell(rb, (r) => r.dosePer20L.original), same: eq(ra?.dosePer20L.original, rb?.dosePer20L.original) },
    { grp: '사용기준', label: '사용적기·방법', a: regCell(ra, (r) => r.timingMethod), b: regCell(rb, (r) => r.timingMethod), same: eq(ra?.timingMethod, rb?.timingMethod) },
    { grp: '성분 및 제품정보', label: '유효성분', a: a.activeIngredient, b: b.activeIngredient, same: eq(a.activeIngredientKey, b.activeIngredientKey) },
    { grp: '성분 및 제품정보', label: '유효성분 함량', a: a.content.display, b: b.content.display, same: eq(a.content.pct, b.content.pct) },
    { grp: '성분 및 제품정보', label: '품목명', a: a.itemName, b: b.itemName, same: eq(a.itemName, b.itemName) },
    { grp: '성분 및 제품정보', label: '제형', a: a.formulation, b: b.formulation, same: eq(a.formulation, b.formulation) },
    { grp: '성분 및 제품정보', label: '회사', a: a.company, b: b.company, same: eq(a.company, b.company) },
    { grp: '사용기준', label: '적용 작물', a: [...new Set(regsA.map((r) => r.crop))].join(', '), b: [...new Set(regsB.map((r) => r.crop))].join(', '), same: null },
    { grp: '사용기준', label: '적용 방제대상', a: regsA.map((r) => r.target).join(', '), b: regsB.map((r) => r.target).join(', '), same: null },
    { grp: '독성 및 주의사항', label: '인축독성', a: a.toxicityHuman, b: b.toxicityHuman, same: eq(a.toxicityHuman, b.toxicityHuman) },
    { grp: '독성 및 주의사항', label: '어독성', a: a.toxicityFish, b: b.toxicityFish, same: eq(a.toxicityFish, b.toxicityFish) },
    { grp: '독성 및 주의사항', label: '약제 특징', a: <SourceText t={a.features} empty="미기재" />, b: <SourceText t={b.features} empty="미기재" />, same: eq(flat(a.features), flat(b.features)), long: true },
    { grp: '독성 및 주의사항', label: '주의사항', a: <SourceText t={a.cautions} empty="미기재" />, b: <SourceText t={b.cautions} empty="미기재" />, same: eq(flat(a.cautions), flat(b.cautions)), long: true },
  ] : [];
  const diffCount = rows.filter((r) => r.same === false).length;
  const GROUPS: Row['grp'][] = ['사용기준', '작용기작', '성분 및 제품정보', '독성 및 주의사항'];
  const verdict = (same: boolean | null) =>
    same === null ? <span className="verdict same">확인 필요</span> : same ? <span className="verdict same">같음</span> : <span className="verdict diff">다름</span>;
  const firstCaution = (p: Product) => p.cautions.sections[0]?.items[0] ?? (p.cautions.original === '없음' ? '원본에 ‘없음’으로 기재' : '미기재');
  const regText = (r?: Registration) => (r ? '등록됨' : '등록정보 확인 불가');

  const Head = ({ p, side }: { p?: Product; side: 'a' | 'b' }) =>
    p ? (
      <div className="cmp-head" style={gvar(groupOf(p)?.color)}>
        <span className="who">{side === 'a' ? '첫 번째 농약' : '두 번째 농약'}</span>
        <Link to={`/product/${encodeURIComponent(p.id)}${qs({ crop, target })}`} className="nm">{p.brandName}</Link>
        <span className="small muted">{p.itemName}</span>
        <GroupChip product={p} />
        <span style={{ display: 'flex', gap: 14 }}>
          <button className="chg" onClick={() => setPicking(side)} aria-label={`${p.brandName} 다른 농약으로 바꾸기`}>바꾸기</button>
          <button className="chg" style={{ color: 'var(--text-2)' }} onClick={() => set({ [side]: null })} aria-label={`${p.brandName} 빼기`}>빼기</button>
        </span>
      </div>
    ) : (
      <button className="cmp-head empty" onClick={() => setPicking(side)} style={{ fontSize: 16.5 }}>
        <span style={{ display: 'grid', justifyItems: 'center', gap: 6 }}><Plus size={28} aria-hidden />{side === 'a' ? '첫 번째 농약 고르기' : '두 번째 농약 고르기'}</span>
      </button>
    );

  const moaVerdict = !cmp ? null
    : cmp.relation === 'same' ? { cls: 'same', text: '두 농약은 작용기작 그룹이 같습니다', Ic: Repeat }
    : cmp.relation === 'different' ? { cls: 'diff', text: '두 농약의 작용기작 그룹이 다릅니다', Ic: ArrowLeftRight }
    : { cls: 'same', text: cmp.headline.replace(/\.$/, ''), Ic: CircleHelp };

  return (
    <>
      <TopBar title="농약 비교하기" />
      <div className="page" style={{ paddingTop: 16 }}>
        <div className="cmp-heads"><Head p={a} side="a" /><Head p={b} side="b" /></div>

        {a && b ? (
          <>
            {ctxs.length > 0 && (
              <>
                <div className="basis-bar">
                  <span className="what"><span className="xs muted" style={{ display: 'block' }}>비교 기준 작물·병해충</span><b>{crop} · {target}</b></span>
                  {ctxs.length > 1 && <button className="btn btn-secondary btn-sm" onClick={() => setCtxSheet(true)}>변경</button>}
                </div>
                {!both && <div style={{ marginTop: 10 }}><WarningNotice>두 농약이 함께 등록된 작물·병해충을 현재 DB에서 확인할 수 없습니다. 사용 기준 항목은 각자의 등록정보가 있을 때만 표시됩니다.</WarningNotice></div>}
                {both && (!ra || !rb) && <div style={{ marginTop: 10 }}><WarningNotice tone="info">현재 DB에서 {!ra ? a.brandName : b.brandName}의 {crop} · {target} 등록정보를 확인할 수 없습니다.</WarningNotice></div>}
              </>
            )}

            <div className="cmp-cols" style={{ ['--ga' as string]: groupOf(a)?.color, ['--gb' as string]: groupOf(b)?.color }}>
            <Section title="핵심 비교">
              <div className="key-rows">
                <div className="key-row">
                  <div className="lbl">{crop} · {target} 등록<span className="verdict same">{ra && rb ? '둘 다 등록' : ra || rb ? '한쪽만 확인됨' : '둘 다 확인 불가'}</span></div>
                  <div className="vals"><div><span className="who">{a.brandName}</span>{regText(ra)}</div><div><span className="who">{b.brandName}</span>{regText(rb)}</div></div>
                </div>
                {moaVerdict && (
                  <div className="key-row">
                    <div className="lbl">작용기작 그룹<span className={`verdict ${moaVerdict.cls}`} style={{ display: 'inline-flex', gap: 5, alignItems: 'center' }}><moaVerdict.Ic size={16} aria-hidden />{cmp!.relation === 'different' ? '다름' : cmp!.relation === 'same' ? '같음' : '확인 필요'}</span></div>
                    <div className="lead">{moaVerdict.text}</div>
                    <div className="vals"><div><GroupChip product={a} /></div><div><GroupChip product={b} /></div></div>
                    <div className="small muted">{cmp!.reasons.join(' ')}</div>
                    <div className="basis">{cmp!.verified ? 'DB 기재 코드 기준 · 공식 자료 대조 완료' : BASIS}</div>
                  </div>
                )}
                <div className="key-row">
                  <div className="lbl">유효성분{verdict(eq(a.activeIngredientKey, b.activeIngredientKey))}</div>
                  <div className="vals"><div>{a.activeIngredient || '미기재'}</div><div>{b.activeIngredient || '미기재'}</div></div>
                </div>
                <div className="key-row">
                  <div className="lbl">수확 며칠 전까지{verdict(eq(ra?.usageLimit.preHarvestDays, rb?.usageLimit.preHarvestDays))}</div>
                  <div className="vals num">
                    <div>{regCell(ra, (r) => <Metric size="md" value={r.usageLimit.preHarvestDays} unit="일 전까지" na="추가 확인 필요" />)}</div>
                    <div>{regCell(rb, (r) => <Metric size="md" value={r.usageLimit.preHarvestDays} unit="일 전까지" na="추가 확인 필요" />)}</div>
                  </div>
                </div>
                <div className="key-row">
                  <div className="lbl">최대 사용 횟수{verdict(eq(ra?.usageLimit.maxApplications, rb?.usageLimit.maxApplications))}</div>
                  <div className="vals num">
                    <div>{regCell(ra, (r) => <Metric size="md" value={r.usageLimit.maxApplications} unit="회 이내" na="추가 확인 필요" />)}</div>
                    <div>{regCell(rb, (r) => <Metric size="md" value={r.usageLimit.maxApplications} unit="회 이내" na="추가 확인 필요" />)}</div>
                  </div>
                </div>
                <div className="key-row">
                  <div className="lbl"><span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><TriangleAlert size={17} color="#B45309" aria-hidden />주요 사용 제한</span></div>
                  <div className="vals small"><div>{firstCaution(a)}</div><div>{firstCaution(b)}</div></div>
                </div>
              </div>
            </Section>

            <Section title="전체 항목 비교" action={<span className="small muted">{rows.length}개 항목 중 {diffCount}개 다름</span>}>
              {GROUPS.map((gname) => {
                const rs = rows.filter((r) => r.grp === gname);
                const d = rs.filter((r) => r.same === false).length;
                return (
                  <Fold key={gname} title={gname} count={`${rs.length}개 · 다름 ${d}`}>
                    {rs.map((r) => (
                      <div key={r.label} className="cmp-row">
                        <div className="lbl">{r.label}{r.same === false && <span className="verdict diff" style={{ fontSize: 14 }}>다름</span>}{r.same === true && <span className="xs muted">같음</span>}</div>
                        <div className={`vals ${r.long ? 'long' : ''}`}><div>{r.a || '미기재'}</div><div>{r.b || '미기재'}</div></div>
                      </div>
                    ))}
                  </Fold>
                );
              })}
            </Section>
            <div style={{ marginTop: 16, display: 'grid', gap: 10 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}><span className="small">{a.brandName}</span><VerificationTag group={groupOf(a)} /><IntlCode product={a} /></div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}><span className="small">{b.brandName}</span><VerificationTag group={groupOf(b)} /><IntlCode product={b} /></div>
              <p className="xs muted" style={{ margin: 0 }}>{CROSS_RESISTANCE_NOTE}</p>
            </div>
            </div>
          </>
        ) : (
          <p className="muted" style={{ marginTop: 16 }}>비교할 농약 두 개를 골라 주세요. 상표명 검색, 포장지 촬영, 내 농약 창고, 방제 기록에서 고를 수 있습니다.</p>
        )}
      </div>
      <ProductPicker open={picking !== null} onClose={() => setPicking(null)} initialTab={get('pick') ? 'inventory' : 'search'} onPick={(id) => set({ [picking ?? 'a']: id, pick: null })}
        title={picking === 'b' ? '두 번째 농약' : '첫 번째 농약'} returnParam={picking ?? 'a'} crop={crop} target={target} excludeId={picking === 'a' ? b?.id : a?.id} />
      <BottomSheet open={ctxSheet} onClose={() => setCtxSheet(false)} title="비교 기준 작물·병해충">
        <div className="chips">
          {ctxs.map((c) => <FilterChip key={`${c.crop}|${c.target}`} pressed={c.crop === crop && c.target === target} onClick={() => { set({ crop: c.crop, target: c.target }); setCtxSheet(false); }}>{c.crop} · {c.target}</FilterChip>)}
        </div>
      </BottomSheet>
    </>
  );
}
