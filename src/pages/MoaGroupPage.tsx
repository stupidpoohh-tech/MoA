import { useParams } from 'react-router-dom';
import { Layers, TriangleAlert } from 'lucide-react';
import { areaEasy, areaName, getGroup, productsOfGroup, registrationsOf } from '../data/repo';
import { DiagramSlot, GroupChip, GroupNode, VerificationTag, gvar } from '../components/moa';
import { ProductRow } from '../components/product';
import { EmptyState, Fold, Section, TopBar } from '../components/ui';
import { qs, useOwned, useQueryState } from '../hooks';
import { CROSS_RESISTANCE_NOTE, VERIFY_NOTE } from '../logic/moa';

const SYS: Record<string, string> = {
  FRAC: 'FRAC(살균제 저항성 대책 위원회) 분류',
  IRAC: 'IRAC(살충제 저항성 대책 위원회) 분류',
  HRAC: 'HRAC(제초제 저항성 대책 위원회) 분류',
};

export default function MoaGroupPage() {
  const { gid } = useParams();
  const g = getGroup(gid ? decodeURIComponent(gid) : null);
  const { get } = useQueryState();
  const owned = useOwned();
  const crop = get('crop');
  const target = get('target');
  if (!g) return (<><TopBar title="작용기작" /><div className="page top"><EmptyState icon={<Layers size={26} />} title="작용기작 그룹을 찾을 수 없습니다." /></div></>);

  const products = productsOfGroup(g.id);
  const here = crop && target ? products.filter((p) => registrationsOf(p.id).some((r) => r.crop === crop && r.target === target)) : products;
  const others = products.filter((p) => !here.includes(p));

  return (
    <>
      <TopBar title="작용기작 알아보기" />
      <div className="page narrow" style={{ paddingTop: 16 }}>
        <header className="moa-panel" style={gvar(g.color)}>
          <div className="top">
            <GroupNode group={g} size="lg" />
            <div style={{ minWidth: 0 }}>
              <GroupChip group={g} />
              <h2 className="h-page" style={{ marginTop: 6 }}>{g.names[0] ?? '이름 미기재'}</h2>
              <div className="sys">{areaName(g.area)} · {SYS[g.system]}</div>
            </div>
          </div>
          <div className="body">
            <div>
              <div className="eyebrow">쉽게 말하면</div>
              <p className="easy" style={{ margin: 0, fontSize: 17.5 }}>{areaEasy(g.area) || '쉬운 설명이 아직 준비되지 않았습니다.'}</p>
            </div>
          </div>
        </header>

        <Section title="작용기작 도식">
          <DiagramSlot groupId={g.id} />
        </Section>

        <Section title="핵심 작용 부위">
          <p style={{ margin: 0, fontSize: 17 }}>{g.sitesOfAction.join(' / ') || '미기재'}</p>
          {g.names.length > 1 && <p className="small muted" style={{ margin: '4px 0 0' }}>작용기작: {g.names.join(' / ')}</p>}
          <div className="moa-panel" style={{ ...gvar(g.color), marginTop: 14, borderRadius: 'var(--r-lg)' }}>
            <div className="body" style={{ padding: 14 }}>
              <div className="facts">
                <div><div className="k">국내 코드</div><div className="v num" style={{ fontSize: 19, fontWeight: 650 }}>{g.domesticCode}</div></div>
                <div><div className="k">국제 코드 ({g.system})</div><div className="v num" style={{ fontSize: 19, fontWeight: 650 }}>{g.internationalCodes.join(', ') || '미확인'}</div></div>
              </div>
              {g.internationalCodes.length > 1 && <div className="xs muted">국내 코드가 같은 약제들이 국제 코드에서는 나뉘어 표기됩니다.</div>}
              <div className="xs muted">상위 작용 영역: {areaName(g.area)}</div>
            </div>
          </div>
        </Section>

        <Section title={crop && target ? `${crop} · ${target} 등록 약제 ${here.length}개` : `이 그룹의 농약 ${products.length}개`}>
          <div className="divided">
            {here.map((p) => <ProductRow key={p.id} product={p} reg={registrationsOf(p.id).find((r) => r.crop === crop && r.target === target) ?? registrationsOf(p.id)[0]} owned={owned(p.id)} to={`/product/${encodeURIComponent(p.id)}${qs({ crop, target })}`} />)}
          </div>
          {others.length > 0 && (
            <>
              <h3 className="h-sub" style={{ marginTop: 18 }}>다른 작물·병해충의 같은 그룹 농약</h3>
              <div className="divided" style={{ marginTop: 6 }}>{others.map((p) => <ProductRow key={p.id} product={p} reg={registrationsOf(p.id)[0]} owned={owned(p.id)} to={`/product/${encodeURIComponent(p.id)}`} />)}</div>
            </>
          )}
        </Section>

        <Section title="확인 상태">
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><VerificationTag group={g} />{g.verification.status !== 'pending' && <span className="xs muted">{g.verification.source} · {g.verification.checkedAt} · {g.verification.checkedBy}</span>}</div>
          <p className="xs muted" style={{ margin: '6px 0 0' }}>{VERIFY_NOTE}</p>
        </Section>

        <section className="section">
          <div className="caution">
            <h3><TriangleAlert size={22} aria-hidden />교차저항성 안내</h3>
            <p style={{ margin: 0 }}>같은 그룹의 약은 작용 부위가 같아, 한 약에 저항성이 생기면 같은 그룹의 다른 약에도 나타날 가능성이 높습니다.</p>
            <p className="small muted" style={{ margin: '8px 0 0' }}>{CROSS_RESISTANCE_NOTE}</p>
          </div>
        </section>

        <div className="section">
          <Fold title="전문 설명" count={g.descriptions.length ? `${g.descriptions.length}건` : undefined}>
            {g.descriptions.length ? g.descriptions.map((d, i) => (
              <div key={i} style={{ marginBottom: 10 }}><p style={{ margin: 0 }}>{d.text}</p><div className="xs muted" style={{ marginTop: 4 }}>코드 매핑 시트 · {d.productIds.map((id) => products.find((p) => p.id === id)?.brandName).join(', ')}</div></div>
            )) : <p className="muted">설명이 DB에 기재되지 않았습니다.</p>}
            <p className="xs muted">{VERIFY_NOTE}</p>
          </Fold>
        </div>
      </div>
    </>
  );
}
