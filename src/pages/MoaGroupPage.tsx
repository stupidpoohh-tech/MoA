import { useParams } from 'react-router-dom';
import { Layers, TriangleAlert } from 'lucide-react';
import { areaEasy, areaName, getGroup, productsOfGroup, registrationsOf } from '../data/repo';
import { DiagramSlot, GroupChip, VerificationTag } from '../components/moa';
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
      <div className="page narrow" style={{ paddingTop: 18 }}>
        <GroupChip group={g} size="lg" />
        <h2 className="h-page" style={{ marginTop: 10 }}>{g.names[0] ?? '이름 미기재'}</h2>
        <div className="muted small" style={{ marginTop: 2 }}>{areaName(g.area)} · {SYS[g.system]}</div>

        <div className="box" style={{ marginTop: 16, borderLeft: `6px solid ${g.color}` }}>
          <div className="small" style={{ fontWeight: 700, color: 'var(--text-2)' }}>쉽게 말하면</div>
          <p style={{ margin: '4px 0 0', fontSize: 18 }}>{areaEasy(g.area) || '쉬운 설명이 아직 준비되지 않았습니다.'}</p>
        </div>

        <Section title="그룹 정보">
          <dl className="rows">
            <div><dt>국내 코드</dt><dd>{g.domesticCode}</dd></div>
            <div><dt>국제 코드</dt><dd>{g.internationalCodes.join(', ') || '미확인'} <span className="xs muted">({g.system})</span>{g.internationalCodes.length > 1 && <div className="xs muted">국내 코드가 같은 약제들이 국제 코드에서는 나뉘어 표기됩니다.</div>}</dd></div>
            <div><dt>작용 영역</dt><dd>{areaName(g.area)} <span className="xs muted">(상위 영역)</span></dd></div>
            <div><dt>작용기작</dt><dd>{g.names.join(' / ') || '미기재'}</dd></div>
            <div><dt>작용점</dt><dd>{g.sitesOfAction.join(' / ') || '미기재'}</dd></div>
            <div><dt>확인 상태</dt><dd><VerificationTag group={g} />{g.verification.status !== 'pending' && <div className="xs muted">{g.verification.source} · {g.verification.checkedAt} · {g.verification.checkedBy}</div>}</dd></div>
          </dl>
        </Section>

        <Section title="작용기작 도식">
          <DiagramSlot groupId={g.id} />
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
