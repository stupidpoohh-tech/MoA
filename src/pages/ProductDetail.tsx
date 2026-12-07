import { Link, useParams } from 'react-router-dom';
import { josa } from '../logic/text';
import { ArrowLeftRight, CalendarPlus, Check, ChevronRight, Package, Scale, TriangleAlert } from 'lucide-react';
import { areaEasy, areaName, db, getProduct, groupOf, registrationsOf, useLabel } from '../data/repo';
import type { TextSections } from '../data/types';
import { DiagramSlot, MoaBadge, VerificationTag } from '../components/moa';
import { EmptyState, FilterChip, Section, TopBar, WarningNotice, showToast } from '../components/ui';
import { addToInventory, qs, useOwned, useQueryState } from '../hooks';
import { useUserData } from '../store/useStore';
import { countUses, defaultSeason } from '../logic/records';
import { todayISO } from '../logic/dates';
import { CROSS_RESISTANCE_NOTE, VERIFY_NOTE } from '../logic/moa';

export function SourceText({ t, empty }: { t: TextSections; empty: string }) {
  if (!t.sections.length) return <p className="muted">{t.original === '없음' ? '원본에 ‘없음’으로 기재되어 있습니다.' : empty}</p>;
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {t.sections.map((s, i) => (
        <div key={i}>
          {s.heading && <div className="sub">{s.heading}</div>}
          <ol className="prose-list">{s.items.map((it, j) => <li key={j}>{it}</li>)}</ol>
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
  if (!p) return (<><TopBar title="농약 상세정보" /><div className="page" style={{ paddingTop: 16 }}><EmptyState icon={<Package size={26} />} title="현재 DB에 없는 농약입니다." action={<Link className="btn btn-secondary" to="/find">농약 찾기</Link>} /></div></>);

  const regs = registrationsOf(p.id);
  const crop = get('crop');
  const target = get('target');
  const reg = regs.find((r) => r.crop === crop && r.target === target) ?? (regs.length === 1 ? regs[0] : regs[0]);
  const notRegisteredForCtx = crop && target && !regs.some((r) => r.crop === crop && r.target === target);
  const g = groupOf(p);
  const isOwned = owned(p.id);
  const season = defaultSeason(todayISO());
  const usedThisSeason = reg ? countUses(records, p.id, reg.crop, season) : 0;
  const ctx = reg ? qs({ crop: reg.crop, target: reg.target }) : '';
  const u = reg?.usageLimit;

  return (
    <>
      <TopBar title="농약 상세정보" />
      <div className="page" style={{ paddingTop: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <h2 className="h-page">{p.brandName}</h2>
              <span className="tag green">{useLabel(p.use)}</span>
            </div>
            <div className="muted" style={{ marginTop: 4 }}>{p.itemName} · {p.company}</div>
          </div>
          <MoaBadge product={p} size="lg" />
        </div>
        <dl className="rows card" style={{ marginTop: 14, padding: '2px 16px' }}>
          <div><dt>유효성분</dt><dd>{p.activeIngredient} {p.content.display && <span className="muted">({p.content.display})</span>}</dd></div>
          <div><dt>작용기작</dt><dd>{p.moaName || '미기재'} <span className="muted small">· 국내 {p.domesticCode} / 국제 {p.mapping.internationalCode ?? '미확인'}</span></dd></div>
          <div><dt>제형</dt><dd>{p.formulation}</dd></div>
        </dl>

        {notRegisteredForCtx && <div style={{ marginTop: 14 }}><WarningNotice>이 농약은 현재 DB에서 <b>{crop} · {target}</b>에 등록정보가 없습니다. 아래는 다른 등록정보입니다.</WarningNotice></div>}

        <Section title="안전사용 핵심정보">
          {regs.length > 1 && (
            <div className="chips" style={{ marginBottom: 12 }}>
              {regs.map((r) => <FilterChip key={r.id} pressed={r.id === reg?.id} onClick={() => set({ crop: r.crop, target: r.target })}>{r.crop} · {r.target}</FilterChip>)}
            </div>
          )}
          {reg && (
            <>
              <p className="small muted" style={{ margin: '0 0 10px' }}><b style={{ color: 'var(--text)' }}>{reg.crop} · {reg.target}</b> 등록 기준</p>
              <div className="kv-grid">
                <div className={`kv ${u?.preHarvestDays == null ? 'unknown' : ''}`}><div className="k">수확 며칠 전까지</div><div className="v num">{u?.preHarvestDays != null ? `${u.preHarvestDays}일 전` : '추가 확인 필요'}</div></div>
                <div className={`kv ${u?.maxApplications == null ? 'unknown' : ''}`}><div className="k">최대 사용 횟수</div><div className="v num">{u?.maxApplications != null ? `${u.maxApplications}회 이내` : '추가 확인 필요'}</div></div>
                <div className="kv"><div className="k">희석배수</div><div className="v num">{reg.dilution.original || '미기재'}</div></div>
                <div className="kv"><div className="k">물 20L당 약량</div><div className="v num">{reg.dosePer20L.original || '미기재'}</div><div className="s">단위: g 또는 mL(원본 표기 g/ml)</div></div>
              </div>
              <p className="xs muted" style={{ marginTop: 8 }}>원문: {u?.original || '기재 없음'}{reg.usageAmount ? ` · 사용량 ${reg.usageAmount}` : ''}</p>
              {usedThisSeason > 0 && (
                <div style={{ marginTop: 10 }}>
                  <WarningNotice tone={u?.maxApplications != null && usedThisSeason >= u.maxApplications ? 'warn' : 'info'}>
                    {season} {reg.crop} 방제 기록에 이 농약이 <b>{usedThisSeason}회</b> 있습니다{u?.maxApplications != null ? ` (등록 최대 ${u.maxApplications}회)` : ''}.
                  </WarningNotice>
                </div>
              )}
            </>
          )}
        </Section>

        <section className="section">
          <div className="caution-box">
            <h3><TriangleAlert size={22} />주의사항</h3>
            <SourceText t={p.cautions} empty="주의사항이 DB에 기재되지 않았습니다. 라벨을 확인해 주세요." />
          </div>
        </section>

        {reg && (
          <Section title="사용 방법">
            <dl className="rows card" style={{ padding: '2px 16px' }}>
              <div><dt>사용적기·방법</dt><dd>{reg.timingMethod || '미기재'}</dd></div>
              <div><dt>사용시기</dt><dd>{u?.original || '미기재'}</dd></div>
              <div><dt>희석배수</dt><dd>{reg.dilution.original || '미기재'}</dd></div>
            </dl>
          </Section>
        )}

        <Section title="약제 특징">
          <div className="card"><SourceText t={p.features} empty="약제 특징이 DB에 기재되지 않았습니다." /></div>
        </Section>

        <Section title="작용기작" action={g && <Link className="link-btn" to={`/moa/${encodeURIComponent(g.id)}${ctx}`}>자세히<ChevronRight size={18} /></Link>}>
          <div className="card" style={{ display: 'grid', gap: 12, borderLeft: `6px solid ${g?.color ?? 'var(--border)'}` }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <b style={{ fontSize: 18 }}>{p.moaName || '이름 미기재'}</b>
              {g && <span className="tag">{areaName(g.area)} 영역</span>}
            </div>
            {g && <p style={{ margin: 0 }}>{areaEasy(g.area)}</p>}
            <div className="small"><b>작용점</b> · {p.siteOfAction || '미기재'}{p.mapping.mapSiteOfAction && p.mapping.mapSiteOfAction !== p.siteOfAction ? ` (코드표: ${p.mapping.mapSiteOfAction})` : ''}</div>
            {p.mapping.description && <div className="small"><b>전문 설명</b> · {p.mapping.description}</div>}
            <div><VerificationTag group={g} /></div>
            {g && <DiagramSlot groupId={g.id} compact />}
            <p className="xs muted" style={{ margin: 0 }}>{VERIFY_NOTE} {CROSS_RESISTANCE_NOTE}</p>
          </div>
        </Section>

        <Section title="적용 작물·방제대상">
          <div className="list">
            {regs.map((r) => (
              <Link key={r.id} to={`/results${qs({ crop: r.crop, target: r.target })}`} className="card tap" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 14 }}>
                <span style={{ flex: 1 }}><b>{r.crop} · {r.target}</b><div className="small muted">{r.usageLimit.original} · {r.dilution.original}</div></span>
                <ChevronRight size={20} />
              </Link>
            ))}
          </div>
          <p className="xs muted">현재 DB에 입력된 등록정보만 표시합니다.</p>
        </Section>

        <Section title="독성">
          <div className="kv-grid">
            <div className="kv"><div className="k">사람·가축(인축)</div><div className="v" style={{ fontSize: 19 }}>{p.toxicityHuman || '미기재'}</div></div>
            <div className="kv"><div className="k">물고기(어독성)</div><div className="v" style={{ fontSize: 19 }}>{p.toxicityFish || '미기재'}</div></div>
          </div>
          <p className="small muted">독성 등급은 대상별 분류일 뿐 제품 전체의 안전성을 뜻하지 않습니다. 등급과 관계없이 보호구 착용 등 라벨의 안전사용수칙을 지켜 주세요.</p>
        </Section>

        <Section title="등록·출처 정보">
          <dl className="rows card" style={{ padding: '2px 16px' }}>
            <div><dt>등록번호</dt><dd className="num">{p.registrationNo ?? '미기재'}</dd></div>
            <div><dt>등록일</dt><dd className="num">{p.registeredDate ?? '미기재'}</dd></div>
            <div><dt>데이터 출처</dt><dd>{db.meta.dataSource ?? '미확인'}<div className="xs muted">원본 {p.source.sheet} {p.sourceRows.join(', ')}행 · 조사자 {p.surveyor || '미기재'}</div></dd></div>
            <div><dt>데이터 확인일</dt><dd>{db.meta.dataCheckedAt ?? <span style={{ color: 'var(--warning)' }}>미확인</span>}</dd></div>
          </dl>
          <p className="small muted">사용 전 반드시 제품 라벨과 최신 공식 등록정보를 확인해 주세요. 이 서비스는 처방이 아닌 정보 검색 서비스입니다.</p>
        </Section>

        <div className="sticky-cta no-print">
          <div className="action-bar">
            <Link to={`/alternatives${qs({ crop: reg?.crop, target: reg?.target, prev: p.id })}`}><ArrowLeftRight size={22} />다른 농약</Link>
            <Link to={`/compare${qs({ a: p.id, crop: reg?.crop, target: reg?.target })}`}><Scale size={22} />비교</Link>
            {isOwned ? (
              <Link className="done" to="/inventory"><Check size={22} />창고에 있음</Link>
            ) : (
              <button onClick={() => { addToInventory(p.id, p.brandName, p.registrationNo); showToast(`${josa(p.brandName, '을/를')} 내 농약 창고에 넣었습니다.`, '/inventory', '창고 보기'); }}><Package size={22} />내 농약에</button>
            )}
            <Link className="main-act" to={`/records/new${qs({ pid: p.id, crop: reg?.crop, target: reg?.target })}`}><CalendarPlus size={22} />방제 기록</Link>
          </div>
        </div>
      </div>
    </>
  );
}
