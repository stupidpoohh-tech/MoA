import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { crops, targetsOf } from '../data/repo';
import { CropCard, TargetCard } from '../components/product';
import { EmptyState, SearchInput, TopBar, WarningNotice } from '../components/ui';
import { qs, useQueryState } from '../hooks';
import { store, useUserData } from '../store/useStore';
import { josa, norm } from '../logic/text';
import { Search } from 'lucide-react';

const TYPES = ['전체', '병해', '해충', '잡초'] as const;
const NEXT: Record<string, { path: string; label: string; title: string }> = {
  results: { path: '/results', label: '검색 결과 보기', title: '내 작물에 맞는 약 찾기' },
  alternatives: { path: '/alternatives', label: '다음: 지난번 농약 고르기', title: '지난번과 다른 약 찾기' },
  harvest: { path: '/harvest', label: '다음: 수확 날짜 고르기', title: '수확 날짜에 맞춰 찾기' },
  moa: { path: '/moa', label: '작용기작 지도 보기', title: '농약 계열 지도' },
  compare: { path: '/compare', label: '비교 화면으로', title: '비교할 작물·방제대상' },
};

export default function Find() {
  const { get, set } = useQueryState();
  const { prefs } = useUserData();
  const nav = useNavigate();
  const next = NEXT[get('next') ?? 'results'] ?? NEXT.results;
  const crop = get('crop');
  const target = get('target');
  const [type, setType] = useState<(typeof TYPES)[number]>('전체');
  const [cropQ, setCropQ] = useState('');
  const [tq, setTq] = useState('');

  // 이전에 고른 작물을 기억해 첫 단계를 줄인다
  useEffect(() => {
    if (!crop && prefs.lastCrop && crops().some((c) => c.name === prefs.lastCrop)) set({ crop: prefs.lastCrop });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cropList = crops().filter((c) => !cropQ || norm(c.name).includes(norm(cropQ)));
  const targets = useMemo(() => (crop ? targetsOf(crop) : []), [crop]);
  const typesPresent = new Set(targets.map((t) => t.type));
  const shown = targets.filter((t) => (type === '전체' || t.type === type) && (!tq || norm(t.name).includes(norm(tq))));
  const selected = targets.find((t) => t.name === target);

  const go = () => {
    if (!crop || !target) return;
    store.setPrefs({ lastCrop: crop, lastTarget: target });
    const extra: Record<string, string | null> = {};
    for (const k of ['prev', 'a', 'b']) extra[k] = get(k);
    nav(`${next.path}${qs({ crop, target, ...extra })}`);
  };

  return (
    <>
      <TopBar title={next.title} />
      <div className="page" style={{ paddingTop: 16 }}>
        <div className="step-label"><b>1</b>작물을 고르세요</div>
        {crops().length > 8 && <div style={{ marginTop: 10 }}><SearchInput value={cropQ} onChange={setCropQ} placeholder="작물 이름 검색" /></div>}
        <div className="crop-grid" style={{ marginTop: 12 }}>
          {cropList.map((c) => (
            <CropCard key={c.id} name={c.name} pressed={crop === c.name} count={targetsOf(c.name).length}
              onClick={() => { set({ crop: c.name, target: null }); setType('전체'); setTq(''); }} />
          ))}
        </div>
        <p className="xs muted" style={{ marginTop: 8 }}>현재 DB에 등록정보가 있는 작물만 표시합니다.</p>

        <div style={{ marginTop: 28 }}>
          <div className="step-label"><b>2</b>방제할 병해충·잡초를 고르세요</div>
          {!crop ? (
            <p className="muted" style={{ marginTop: 10 }}>먼저 작물을 골라 주세요.</p>
          ) : (
            <>
              <div className="seg" style={{ marginTop: 12 }}>
                {TYPES.map((t) => (
                  <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)} disabled={t !== '전체' && !typesPresent.has(t)} style={t !== '전체' && !typesPresent.has(t) ? { opacity: 0.4 } : undefined}>
                    {t}
                  </button>
                ))}
              </div>
              {targets.length > 4 && <div style={{ marginTop: 10 }}><SearchInput value={tq} onChange={setTq} placeholder="병해충 이름 검색" /></div>}
              <div className="list" style={{ marginTop: 12 }}>
                {shown.map((t) => (
                  <TargetCard key={t.id} target={t} count={t.registrationIds.length} pressed={target === t.name} onClick={() => set({ target: t.name })} />
                ))}
                {shown.length === 0 && <EmptyState icon={<Search size={26} />} title="해당하는 방제대상이 현재 DB에 없습니다." />}
              </div>
              <p className="xs muted" style={{ marginTop: 8 }}>그림은 구분을 돕는 표시이며 병해충을 진단하지 않습니다. 사진이 등록되면 참고용으로 함께 보입니다.</p>
            </>
          )}
        </div>

        {crop && target && !selected && <div style={{ marginTop: 12 }}><WarningNotice>‘{target}’{josa(target, '은/는').slice(target.length)} {crop}의 방제대상 목록에 없습니다. 다시 골라 주세요.</WarningNotice></div>}

        <div className="sticky-cta">
          <button className="btn btn-primary btn-block" disabled={!selected} onClick={go}>
            {selected ? `${next.label}${next.path === '/results' ? ` (${selected.registrationIds.length}개)` : ''}` : '작물과 방제대상을 골라 주세요'}
          </button>
        </div>
      </div>
    </>
  );
}
