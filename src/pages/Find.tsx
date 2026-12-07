import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { crops, targetsOf } from '../data/repo';
import { CropCard, CropRow, TargetCard } from '../components/product';
import { EmptyState, SearchInput, TopBar, WarningNotice } from '../components/ui';
import { qs, useQueryState } from '../hooks';
import { store, useUserData } from '../store/useStore';
import { josa, norm } from '../logic/text';
import { Search } from 'lucide-react';

const TYPES = ['전체', '병해', '해충', '잡초'] as const;
const NEXT: Record<string, { path: string; label: string; title: string }> = {
  results: { path: '/results', label: '농약 확인하기', title: '내 작물에 맞는 약 찾기' },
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
    if (crop) return;
    if (crops().length === 1) set({ crop: crops()[0].name });
    else if (prefs.lastCrop && crops().some((c) => c.name === prefs.lastCrop)) set({ crop: prefs.lastCrop });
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
    for (const k of ['prev', 'a', 'b', 'harvest']) extra[k] = get(k);
    nav(`${next.path}${qs({ crop, target, ...extra })}`);
  };

  const single = crops().length === 1;
  const ctaLabel = !selected ? '작물과 병해충을 골라 주세요'
    : next.path === '/results' ? `농약 ${selected.registrationIds.length}개 확인하기` : next.label;

  return (
    <>
      <TopBar title={next.title} />
      <div className="page" style={{ paddingTop: 18 }}>
        <h2 className="question">어떤 작물을 재배하시나요?</h2>
        {crops().length > 8 && <div style={{ marginBottom: 10 }}><SearchInput value={cropQ} onChange={setCropQ} placeholder="작물 이름 검색" /></div>}
        {single ? (
          <CropRow name={cropList[0].name} pressed={crop === cropList[0].name} count={targetsOf(cropList[0].name).length}
            onClick={() => { set({ crop: cropList[0].name, target: null }); setType('전체'); setTq(''); }} />
        ) : (
          <div className="crop-grid">
            {cropList.map((c) => (
              <CropCard key={c.id} name={c.name} pressed={crop === c.name} count={targetsOf(c.name).length}
                onClick={() => { set({ crop: c.name, target: null }); setType('전체'); setTq(''); }} />
            ))}
          </div>
        )}
        <p className="xs muted" style={{ marginTop: 8 }}>{single ? '현재 DB에는 이 작물의 등록정보만 있습니다.' : '현재 DB에 등록정보가 있는 작물만 표시합니다.'}</p>

        <div style={{ marginTop: 28 }}>
          <h2 className="question">어떤 병해충이 발생했나요?</h2>
          {!crop ? (
            <p className="muted">먼저 작물을 골라 주세요.</p>
          ) : (
            <>
              {typesPresent.size > 1 && (
                <div className="seg" style={{ marginBottom: 12 }}>
                  {TYPES.filter((t) => t === '전체' || typesPresent.has(t)).map((t) => (
                    <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)}>{t}</button>
                  ))}
                </div>
              )}
              {targets.length > 4 && <div style={{ marginBottom: 10 }}><SearchInput value={tq} onChange={setTq} placeholder="병해충 이름 검색" /></div>}
              <div className="target-list">
                {shown.map((t) => (
                  <TargetCard key={t.id} target={t} count={t.registrationIds.length} pressed={target === t.name} onClick={() => set({ target: t.name })} />
                ))}
              </div>
              {shown.length === 0 && <EmptyState icon={<Search size={26} />} title="해당하는 병해충이 현재 DB에 없습니다." />}
              <p className="xs muted" style={{ marginTop: 8 }}>그림은 구분을 돕는 표시이며 병해충을 진단하지 않습니다.{typesPresent.size === 1 ? ` 현재 DB의 ${crop} 등록정보는 모두 ${[...typesPresent][0]}입니다.` : ''}</p>
            </>
          )}
        </div>

        {crop && target && !selected && <div style={{ marginTop: 12 }}><WarningNotice>‘{target}’{josa(target, '은/는').slice(target.length)} {crop}의 병해충 목록에 없습니다. 다시 골라 주세요.</WarningNotice></div>}

        <div className="bottom-actions one">
          <button className="btn btn-primary btn-block" disabled={!selected} onClick={go}>{ctaLabel}</button>
        </div>
      </div>
    </>
  );
}
