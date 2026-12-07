import { useParams } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { areaEasy, areaName, getGroup, productsOfGroup, registrationsOf } from '../data/repo';
import { DiagramSlot, MoaBadge, VerificationTag } from '../components/moa';
import { ProductCard } from '../components/product';
import { EmptyState, Section, TopBar, WarningNotice } from '../components/ui';
import { qs, useOwned, useQueryState } from '../hooks';
import { CROSS_RESISTANCE_NOTE } from '../logic/moa';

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
  if (!g) return (<><TopBar title="작용기작" /><div className="page" style={{ paddingTop: 16 }}><EmptyState icon={<Layers size={26} />} title="작용기작 그룹을 찾을 수 없습니다." /></div></>);

  const products = productsOfGroup(g.id);
  const here = crop && target ? products.filter((p) => registrationsOf(p.id).some((r) => r.crop === crop && r.target === target)) : products;
  const others = products.filter((p) => !here.includes(p));

  return (
    <>
      <TopBar title="작용기작 알아보기" />
      <div className="page" style={{ paddingTop: 18 }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <MoaBadge group={g} size="lg" />
          <div style={{ minWidth: 0 }}>
            <h2 className="h-page" style={{ fontSize: 25 }}>{g.names[0] ?? '이름 미기재'}</h2>
            <div className="muted small">{SYS[g.system]}</div>
          </div>
        </div>

        <div className="card" style={{ marginTop: 16, borderLeft: `6px solid ${g.color}` }}>
          <div className="small" style={{ fontWeight: 700, color: 'var(--text-2)' }}>쉽게 말하면</div>
          <p style={{ margin: '4px 0 0', fontSize: 18 }}>{areaEasy(g.area)}</p>
        </div>

        <Section title="그룹 정보">
          <dl className="rows card" style={{ padding: '2px 16px' }}>
            <div><dt>국내 코드</dt><dd>{g.domesticCode}</dd></div>
            <div><dt>국제 코드</dt><dd>{g.internationalCodes.join(', ') || '미확인'}{g.internationalCodes.length > 1 && <div className="xs muted">국내 코드가 같은 약제들이 국제 코드에서는 나뉘어 표기됩니다.</div>}</dd></div>
            <div><dt>분류</dt><dd>{g.system}</dd></div>
            <div><dt>작용 영역</dt><dd>{areaName(g.area)} <span className="xs muted">(상위 영역)</span></dd></div>
            <div><dt>작용기작</dt><dd>{g.names.join(' / ') || '미기재'}</dd></div>
            <div><dt>작용점</dt><dd>{g.sitesOfAction.join(' / ') || '미기재'}</dd></div>
          </dl>
          <div style={{ marginTop: 10 }}><VerificationTag group={g} />{g.verification.status !== 'pending' && <span className="xs muted"> {g.verification.source} · {g.verification.checkedAt} · {g.verification.checkedBy}</span>}</div>
        </Section>

        <Section title="전문 설명">
          {g.descriptions.length ? (
            <div className="list">{g.descriptions.map((d, i) => (
              <div key={i} className="card"><p style={{ margin: 0 }}>{d.text}</p><div className="xs muted" style={{ marginTop: 6 }}>코드 매핑 시트 · {d.productIds.map((id) => products.find((p) => p.id === id)?.brandName).join(', ')}</div></div>
            ))}</div>
          ) : <p className="muted">설명이 DB에 기재되지 않았습니다.</p>}
        </Section>

        <Section title="작용기작 도식">
          <DiagramSlot groupId={g.id} />
        </Section>

        <Section title={crop && target ? `${crop} · ${target} 등록 약제 (${here.length})` : `이 그룹의 농약 (${products.length})`}>
          <div className="list">
            {here.map((p) => <ProductCard key={p.id} product={p} reg={registrationsOf(p.id).find((r) => r.crop === crop && r.target === target) ?? registrationsOf(p.id)[0]} owned={owned(p.id)} to={`/product/${encodeURIComponent(p.id)}${qs({ crop, target })}`} />)}
          </div>
          {others.length > 0 && (
            <>
              <h3 className="h-sub" style={{ marginTop: 18 }}>다른 작물·방제대상의 같은 그룹 농약</h3>
              <div className="list" style={{ marginTop: 10 }}>{others.map((p) => <ProductCard key={p.id} product={p} reg={registrationsOf(p.id)[0]} owned={owned(p.id)} to={`/product/${encodeURIComponent(p.id)}`} />)}</div>
            </>
          )}
        </Section>

        <div style={{ marginTop: 18 }}>
          <WarningNotice>
            <b>교차저항성 안내</b>
            <div className="small" style={{ marginTop: 4 }}>같은 그룹의 약은 작용 부위가 같아, 한 약에 저항성이 생기면 같은 그룹의 다른 약에도 나타날 가능성이 높습니다. {CROSS_RESISTANCE_NOTE}</div>
          </WarningNotice>
        </div>
      </div>
    </>
  );
}
