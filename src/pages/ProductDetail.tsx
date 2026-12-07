import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { josa } from '../logic/text';
import { ArrowLeftRight, CalendarPlus, Check, ChevronRight, House, Package, PackagePlus, Scale, TriangleAlert } from 'lucide-react';
import { areaEasy, areaName, db, getProduct, groupOf, registrationsOf, useLabel } from '../data/repo';
import type { TextSections } from '../data/types';
import { DiagramSlot, GroupChip, GroupNode, VerificationTag, gvar } from '../components/moa';
import { EmptyState, FilterChip, Fold, Metric, Section, TopBar, WarningNotice, showToast } from '../components/ui';
import { addToInventory, qs, useOwned, useQueryState } from '../hooks';
import { useUserData } from '../store/useStore';
import { countUses, defaultSeason } from '../logic/records';
import { todayISO } from '../logic/dates';
import { CROSS_RESISTANCE_NOTE, VERIFY_NOTE } from '../logic/moa';

/** 금지·필수 문장 — 원문은 그대로 두고 굵기만 달리한다 */
const KEY_RE = /(사용하지 마|절대|금지|하지 마십시오|마십시오|반드시)/;
export function SourceText({ t, empty, emphasize }: { t: TextSections; empty: string; emphasize?: boolean }) {
  if (!t.sections.length) return <p className="muted">{t.original === '없음' ? '원본에 ‘없음’으로 기재되어 있습니다.' : empty}</p>;
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {t.sections.map((s, i) => (
        <div key={i}>
          {s.heading && <div className="sub">{s.heading}</div>}
          <ol className="prose-list">{s.items.map((it, j) => <li key={j} className={emphasize && KEY_RE.test(it) ? 'key' : undefined}>{it}</li>)}</ol>
        </div>
      ))}
    </div>
  );
}

export default function ProductDetail() {
  const { id } = useParams();
  const { get, set } = useQueryState();
  const p = getProduct(id ? decodeURIComponent(id) : null);
  const owned = useOwned();
  const { records } = useUserData();
  const active = useScrollSpy(SECTIONS.map((x) => x.id));
  if (!p) return (<><TopBar title="농약 상세정보" /><div className="page top"><EmptyState icon={<Package size={26} />} title="현재 DB에 없는 농약입니다." action={<Link className="btn btn-secondary" to="/find">농약 찾기</Link>} /></div></>);

  const regs = registrationsOf(p.id);
  const crop = get('crop');
  const target = get('target');
  const reg = regs.find((r) => r.crop === crop && r.target === target) ?? regs[0];
  const notRegisteredForCtx = crop && target && !regs.some((r) => r.crop === crop && r.target === target);
  const g = groupOf(p);
  const isOwned = owned(p.id);
  const season = defaultSeason(todayISO());
  const usedThisSeason = reg ? countUses(records, p.id, reg.crop, season) : 0;
  const ctx = reg ? qs({ crop: reg.crop, target: reg.target }) : '';
  const u = reg?.usageLimit;
  const save = () => { addToInventory(p.id, p.brandName, p.registrationNo); showToast(`${josa(p.brandName, '을/를')} 내 농약 창고에 넣었습니다.`, '/inventory', '창고 보기'); };

  const dil = reg?.dilution.factor;
  const dose = reg?.dosePer20L;
  const doseUnitClear = dose?.unit === 'g' || dose?.unit === 'ml' || dose?.unit === 'mL';

  const usage = (
    <section id="use" className="section" style={{ marginTop: 20 }}>
      {notRegisteredForCtx && <div style={{ marginBottom: 12 }}><WarningNotice>현재 DB에서 <b>{crop} · {target}</b>의 등록정보를 확인할 수 없습니다. 아래는 이 농약의 다른 등록정보입니다.</WarningNotice></div>}
      <div className="section-head">
        <h2 className="h-sec">{reg ? `${reg.crop} · ${reg.target} 등록정보` : '사용 정보'}</h2>
      </div>
      {regs.length > 1 && (
        <div className="chips" style={{ margin: '0 0 12px' }} aria-label="다른 등록정보 보기">
          {regs.map((r) => <FilterChip key={r.id} pressed={r.id === reg?.id} onClick={() => set({ crop: r.crop, target: r.target })}>{r.crop} · {r.target}</FilterChip>)}
        </div>
      )}
      {reg ? (
        <>
          <div className="safety core-kv">
            <div className="hero kv">
              <div className="k">수확 전 마지막 사용</div>
              <div style={{ marginTop: 4 }}><Metric size="lg" pre="수확" value={u?.preHarvestDays} unit="일 전까지" na="추가 확인 필요" /></div>
            </div>
            <div className="grid3">
              <div className="kv"><div className="k">최대 사용 횟수</div><Metric size="sm" value={u?.maxApplications} unit="회 이내" na="확인 필요" /></div>
              <div className="kv"><div className="k">희석배수</div><Metric size="sm" value={dil != null ? dil.toLocaleString('ko-KR') : reg.dilution.original || null} unit={dil != null ? '배' : undefined} na="미기재" /></div>
              <div className={`kv ${doseUnitClear ? '' : 'unknown'}`}><div className="k">물 20L당 약량</div><Metric size="sm" value={dose?.original || null} unit={doseUnitClear ? dose?.unit : undefined} na="미기재" />{!doseUnitClear && dose?.original && <div className="s" style={{ color: 'var(--warning-text)' }}>단위 확인 필요 · 원본 “{dose.unit ?? '미기재'}”</div>}</div>
            </div>
            <div className="foot">원문: {u?.original || '기재 없음'}{reg.usageAmount ? ` · 사용량 ${reg.usageAmount}` : ''}{reg.timingMethod ? ` · ${reg.timingMethod}` : ''}</div>
          </div>
          {usedThisSeason > 0 && (
            <div style={{ marginTop: 10 }}>
              <WarningNotice tone={u?.maxApplications != null && usedThisSeason >= u.maxApplications ? 'warn' : 'info'}>
                {season} {reg.crop} 방제 기록에 이 농약이 <b>{usedThisSeason}회</b> 있습니다{u?.maxApplications != null ? ` (등록 최대 ${u.maxApplications}회)` : ''}.
              </WarningNotice>
            </div>
          )}
        </>
      ) : <p className="muted">현재 DB에서 이 농약의 등록정보를 확인할 수 없습니다.</p>}
    </section>
  );

  const cautions = (
    <section id="caution" className="section">
      <div className="caution">
        <h3><TriangleAlert size={22} aria-hidden />사용 제한 및 주의사항</h3>
        <SourceText t={p.cautions} emphasize empty="주의사항이 DB에 기재되지 않았습니다. 라벨을 확인해 주세요." />
      </div>
      {p.cautions.original && p.cautions.original !== '없음' && (
        <div style={{ marginTop: 12 }}>
          <Fold title="주의사항 원문 보기"><p className="small" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{p.cautions.original}</p></Fold>
        </div>
      )}
    </section>
  );

  const howTo = reg && (
    <Section title="사용 방법">
      <dl className="rows">
        <div><dt>사용적기·방법</dt><dd>{reg.timingMethod || '미기재'}</dd></div>
        <div><dt>사용시기</dt><dd>{u?.original || '미기재'}</dd></div>
        <div><dt>희석배수</dt><dd className="num">{reg.dilution.original || '미기재'}</dd></div>
      </dl>
    </Section>
  );

  const moa = (
    <section id="moa" className="section">
      <h2 className="h-sec" style={{ marginBottom: 12 }}>이 농약은 어떻게 작용하나요?</h2>
      <div className="moa-panel" style={gvar(g?.color)}>
        <div className="top">
          <GroupNode product={p} size="lg" />
          <div style={{ minWidth: 0 }}>
            <GroupChip product={p} />
            <div className="nm" style={{ marginTop: 4 }}>{p.moaName || '작용기작 이름 미기재'}</div>
            <div className="sys num">국제 코드 {p.mapping.internationalCode || '미확인'}{p.system ? ` · ${p.system}` : ''}</div>
          </div>
        </div>
        <div className="body">
          {g && <div><div className="eyebrow">쉽게 말하면 · {areaName(g.area)}</div><div className="easy">{areaEasy(g.area)}</div></div>}
          <div className="facts">
            <div><div className="k">작용점</div><div className="v">{p.siteOfAction || '미기재'}{p.mapping.mapSiteOfAction && p.mapping.mapSiteOfAction !== p.siteOfAction ? ` (코드표: ${p.mapping.mapSiteOfAction})` : ''}</div></div>
            <div><div className="k">국내 / 국제 코드</div><div className="v num">{p.domesticCode || '미확인'} / {p.mapping.internationalCode || '미확인'}</div></div>
          </div>
          {g && <DiagramSlot groupId={g.id} compact />}
          {p.mapping.description && <Fold title="전문 설명"><p className="small" style={{ margin: 0 }}>{p.mapping.description}</p></Fold>}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><VerificationTag group={g} /></div>
          <p className="xs muted" style={{ margin: 0 }}>{VERIFY_NOTE} {CROSS_RESISTANCE_NOTE}</p>
          <div className="divided">
            {g && <Link className="row-link" to={`/moa/${encodeURIComponent(g.id)}${ctx}`}><span className="grow"><span className="ttl">같은 그룹 농약 보기</span><span className="sub">{g.domesticCode} 그룹 · {g.productIds.length}개</span></span><ChevronRight className="chev" size={20} /></Link>}
            <Link className="row-link" to={`/compare${qs({ a: p.id, crop: reg?.crop, target: reg?.target })}`}><Scale size={22} color="#245D40" aria-hidden /><span className="grow"><span className="ttl">다른 농약과 비교하기</span></span><ChevronRight className="chev" size={20} /></Link>
          </div>
        </div>
      </div>
    </section>
  );

  const basics = (
    <section id="basic">
      <Section title="약제 특징">
        <SourceText t={p.features} empty="약제 특징이 DB에 기재되지 않았습니다." />
      </Section>

      <Section title="독성">
        <div className="kv-grid">
          <div className="kv"><div className="k">사람·가축(인축)</div><div className="v">{p.toxicityHuman || '미기재'}</div></div>
          <div className="kv"><div className="k">물고기(어독성)</div><div className="v">{p.toxicityFish || '미기재'}</div></div>
        </div>
        <p className="small muted">독성 등급은 대상별 분류일 뿐 제품 전체의 안전성을 뜻하지 않습니다. 등급과 관계없이 보호구 착용 등 라벨의 안전사용수칙을 지켜 주세요.</p>
      </Section>

      <Section title="적용 작물·병해충">
        <div className="divided">
          {regs.map((r) => (
            <Link key={r.id} to={`/results${qs({ crop: r.crop, target: r.target })}`} className="row-link">
              <span className="grow"><span className="ttl">{r.crop} · {r.target}</span><span className="sub">{r.usageLimit.original} · {r.dilution.original}</span></span>
              <ChevronRight className="chev" size={20} />
            </Link>
          ))}
        </div>
        <p className="xs muted">현재 DB에 입력된 등록정보만 표시합니다.</p>
      </Section>

      <div className="section">
        <Fold title="기본 정보" count="성분 · 회사 · 등록번호 · 출처">
          <dl className="rows">
            <div><dt>유효성분</dt><dd>{p.activeIngredient || '미기재'}</dd></div>
            <div><dt>함량</dt><dd>{p.content.display || p.content.original || '미기재'}</dd></div>
            <div><dt>제형</dt><dd>{p.formulation || '미기재'}</dd></div>
            <div><dt>회사</dt><dd>{p.company || '미기재'}</dd></div>
            <div><dt>등록번호</dt><dd className="num">{p.registrationNo ?? '미기재'}</dd></div>
            <div><dt>등록일</dt><dd className="num">{p.registeredDate ?? '미기재'}</dd></div>
            <div><dt>데이터 출처</dt><dd>{db.meta.dataSource ?? '미확인'}<div className="xs muted">원본 {p.source.sheet} {p.sourceRows.join(', ')}행 · 조사자 {p.surveyor || '미기재'}</div></dd></div>
            <div><dt>데이터 확인일</dt><dd>{db.meta.dataCheckedAt ?? <span style={{ color: 'var(--warning-text)' }}>미확인</span>}</dd></div>
          </dl>
        </Fold>
      </div>
      <p className="small muted">사용 전 반드시 제품 라벨과 최신 공식 등록정보를 확인해 주세요. 이 서비스는 처방이 아닌 정보 검색 서비스입니다.</p>
    </section>
  );

  return (
    <>
      <TopBar title="농약 상세정보" home />
      <div className="page" style={{ paddingTop: 16 }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0 }}>
            <div className="eyebrow">{useLabel(p.use)} · {p.itemName}</div>
            <h2 className="h-page">{p.brandName}</h2>
            <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><GroupChip product={p} /><span className="xs muted num">국제 코드 {p.mapping.internationalCode || '미확인'}</span></div>
          </div>
          {isOwned ? (
            <Link className="btn btn-soft btn-sm" to="/inventory" style={{ flex: 'none' }}><Check size={18} aria-hidden />창고에 있음</Link>
          ) : (
            <button className="btn btn-secondary btn-sm" style={{ flex: 'none' }} onClick={save}><PackagePlus size={18} aria-hidden />창고에 저장</button>
          )}
        </header>

        <nav className="anchors no-print" aria-label="상세정보 바로가기" style={{ marginTop: 14 }}>
          {SECTIONS.map((x) => <a key={x.id} href={`#${x.id}`} className={active === x.id ? 'on' : ''} aria-current={active === x.id ? 'true' : undefined} onClick={(e) => { e.preventDefault(); document.getElementById(x.id)?.scrollIntoView({ block: 'start' }); }}>{x.label}</a>)}
        </nav>

        <div className="split wide-left">
          <div>
            {usage}
            {cautions}
            {howTo}
          </div>
          <div>
            {moa}
            {basics}
          </div>
        </div>

        <div className="bottom-actions fixed no-print">
          <Link className="btn btn-ghost home-act" to="/" aria-label="홈으로" style={{ padding: '0 14px' }}><House size={20} aria-hidden /></Link>
          <Link className="btn btn-secondary" to={`/alternatives${qs({ crop: reg?.crop, target: reg?.target, prev: p.id })}`}><ArrowLeftRight size={19} aria-hidden />다른 약 찾기</Link>
          <Link className="btn btn-primary" to={`/records/new${qs({ pid: p.id, crop: reg?.crop, target: reg?.target })}`}><CalendarPlus size={19} aria-hidden />방제 기록하기</Link>
        </div>
      </div>
    </>
  );
}

const SECTIONS = [
  { id: 'use', label: '사용정보' },
  { id: 'caution', label: '주의사항' },
  { id: 'moa', label: '작용기작' },
  { id: 'basic', label: '기본정보' },
];

/** 화면에 보이는 섹션을 바로가기에 표시 */
function useScrollSpy(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const onScroll = () => {
      let cur = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < 150) cur = id;
      }
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) cur = ids[ids.length - 1];
      setActive(cur);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [ids.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return active;
}
