import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Download, FileCheck, Upload } from 'lucide-react';
import { db } from '../data/repo';
import { makeBackup, validateBackup, type BackupCheck } from '../store/backup';
import { store, useUserData } from '../store/useStore';
import { BottomSheet, Section, TopBar, WarningNotice, showToast } from '../components/ui';
import { todayISO } from '../logic/dates';
import { CROSS_RESISTANCE_NOTE } from '../logic/moa';

declare const __BUILD_TARGET__: string;

export default function More() {
  const data = useUserData();
  const fileRef = useRef<HTMLInputElement>(null);
  const [check, setCheck] = useState<BackupCheck | null>(null);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(makeBackup(data), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `farm-moa-backup-${todayISO()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const onFile = async (f?: File) => {
    if (!f) return;
    try { setCheck(validateBackup(JSON.parse(await f.text()))); } catch { setCheck({ ok: false, error: 'JSON 파일을 읽을 수 없습니다.' }); }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <>
      <TopBar title="이용 안내 · 백업" />
      <div className="page" style={{ paddingTop: 16 }}>
        <Section title="팜모아는 이런 서비스입니다">
          <div className="card" style={{ display: 'grid', gap: 10 }}>
            <p style={{ margin: 0 }}>작물과 병해충에 등록된 농약을 찾고, 지난번에 쓴 농약과 <b>작용기작(농약 계열)</b>이 다른 약을 비교해 볼 수 있는 정보 서비스입니다. 회원가입 없이 바로 쓸 수 있습니다.</p>
            <p style={{ margin: 0 }} className="small muted">농약을 처방하지 않습니다. 사용 전 반드시 제품 라벨과 최신 공식 등록정보를 확인해 주세요.</p>
          </div>
        </Section>

        <Section title="알아 두실 점">
          <div className="list">
            <WarningNotice>{CROSS_RESISTANCE_NOTE}</WarningNotice>
            <WarningNotice tone="info">
              <div style={{ display: 'grid', gap: 4 }}>
                <div>· 현재 DB는 농약사용지침서에서 조사자가 추출한 <b>단제(한 가지 성분)</b> 농약만 담고 있습니다. 혼합제는 검색되지 않습니다.</div>
                <div>· 검색 결과가 없으면 ‘현재 DB에 없음’을 뜻하며, 실제 등록 농약이 없다는 뜻은 아닙니다.</div>
                <div>· 작용기작 코드는 조사자가 기록한 값이며 공식 자료 대조 상태를 함께 표시합니다.</div>
                <div>· ‘수확 며칠 전까지’ 비교는 일수 조건만 확인하며, 사용 가능 여부를 판정하지 않습니다.</div>
              </div>
            </WarningNotice>
          </div>
        </Section>

        <Section title="내 데이터 백업">
          <div className="card" style={{ display: 'grid', gap: 12 }}>
            <div className="small">이 기기에 저장된 내용: 보유 농약 <b>{data.inventory.length}개</b>, 방제 기록 <b>{data.records.length}건</b></div>
            <WarningNotice tone="info">기록은 이 기기의 브라우저에만 저장됩니다. 브라우저 데이터를 지우거나 다른 기기를 쓰면 보이지 않으니, 가끔 파일로 내보내 두세요.{!store.isPersistent() && <b> 현재 브라우저가 저장을 허용하지 않아 기록이 유지되지 않을 수 있습니다.</b>}</WarningNotice>
            <div className="btn-row">
              <button className="btn btn-secondary" onClick={exportJson}><Download size={18} />파일로 내보내기</button>
              <button className="btn btn-secondary" onClick={() => fileRef.current?.click()}><Upload size={18} />파일에서 가져오기</button>
            </div>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          </div>
        </Section>

        <Section title="데이터 정보">
          <dl className="rows card" style={{ padding: '2px 16px' }}>
            <div><dt>출처</dt><dd>{db.meta.dataSource ?? '미확인'}</dd></div>
            <div><dt>원본 파일</dt><dd className="small">{db.meta.sourceFile}<div className="xs muted" style={{ wordBreak: 'break-all' }}>SHA-256 {db.meta.sourceSha256.slice(0, 16)}…</div></dd></div>
            <div><dt>데이터 확인일</dt><dd>{db.meta.dataCheckedAt ?? <span style={{ color: 'var(--warning)' }}>미확인</span>}</dd></div>
            <div><dt>DB 생성</dt><dd className="small num">{db.meta.generatedAt.slice(0, 10)}</dd></div>
            <div><dt>수록 범위</dt><dd className="small">농약 {db.products.length}개 · 등록정보 {db.registrations.length}건 · 작용기작 그룹 {db.moaGroups.length}개 · 작물-방제대상 {db.targets.length}세트</dd></div>
            <div><dt>버전</dt><dd className="small">{__BUILD_TARGET__ === 'single' ? '제출용 단일 HTML' : '웹 배포판'}</dd></div>
          </dl>
          <Link to="/verify" className="card tap" style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 }}>
            <FileCheck size={22} color="#216B45" />
            <span style={{ flex: 1 }}><b>데이터 검증 화면</b><div className="small muted">Excel 행수 대조 · 무작위 3개 약제 결과 확인</div></span>
            <ChevronRight size={20} />
          </Link>
        </Section>
      </div>

      <BottomSheet open={!!check} onClose={() => setCheck(null)} title="백업 가져오기">
        {check && !check.ok && <WarningNotice tone="danger">{check.error}</WarningNotice>}
        {check && check.ok && (
          <div style={{ display: 'grid', gap: 12 }}>
            <p style={{ margin: 0 }}>파일에 보유 농약 <b>{check.inventory.length}개</b>, 방제 기록 <b>{check.records.length}건</b>이 있습니다.{check.skipped ? ` 형식이 맞지 않는 ${check.skipped}개 항목은 제외합니다.` : ''}</p>
            <WarningNotice tone="info">지금 있는 기록은 그대로 두고, 없는 항목만 더합니다. 같은 기록이나 이미 창고에 있는 농약은 건너뜁니다.</WarningNotice>
            <div className="btn-row">
              <button className="btn btn-ghost" onClick={() => setCheck(null)}>취소</button>
              <button className="btn btn-primary" onClick={() => { const r = store.merge(check); setCheck(null); showToast(`창고 ${r.inventoryAdded}개, 기록 ${r.recordsAdded}건을 더했습니다.`); }}>가져오기</button>
            </div>
          </div>
        )}
      </BottomSheet>
    </>
  );
}
