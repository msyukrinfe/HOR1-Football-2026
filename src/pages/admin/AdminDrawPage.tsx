import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, Shuffle } from 'lucide-react';
import { TeamLogo } from '../../components/branding/TeamLogo';
import { useAuth } from '../../context/AuthContext';
import { useCompetition } from '../../context/CompetitionContext';
import { GROUP_A_CODES } from '../../lib/competition/constants';
import {
  calculatePenaltyEligibility,
  canModifyGroupADraw,
  validateGroupADraw,
} from '../../lib/competition/engine';
import { toThaiFirebaseError } from '../../lib/firebase/errors';
import { saveGroupADrawTransaction } from '../../lib/firebase/service';

export const AdminDrawPage: React.FC = () => {
  const { user } = useAuth();
  const { draw, matches, isSeeded } = useCompetition();

  const [posA, setPosA] = useState<number | null>(draw?.positionA ?? null);
  const [posB, setPosB] = useState<number | null>(draw?.positionB ?? null);
  const [posC, setPosC] = useState<number | null>(draw?.positionC ?? null);
  const [posD, setPosD] = useState<number | null>(draw?.positionD ?? null);
  const [posE, setPosE] = useState<number | null>(draw?.positionE ?? null);

  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (draw) {
      setPosA(draw.positionA);
      setPosB(draw.positionB);
      setPosC(draw.positionC);
      setPosD(draw.positionD);
      setPosE(draw.positionE);
    }
  }, [draw]);

  const modifyStatus = canModifyGroupADraw(matches);
  const validation = validateGroupADraw({
    positionA: posA,
    positionB: posB,
    positionC: posC,
    positionD: posD,
    positionE: posE,
  });

  const a11Penalty = calculatePenaltyEligibility(posA, posC);
  const a12Penalty = calculatePenaltyEligibility(posB, posD);

  const handleConfirmSave = async () => {
    if (!user || !validation.valid) return;
    setShowConfirm(false);
    setSaving(true);
    setFeedback(null);
    try {
      await saveGroupADrawTransaction({
        positionA: posA!,
        positionB: posB!,
        positionC: posC!,
        positionD: posD!,
        positionE: posE!,
        actorUid: user.uid,
        expectedVersion: draw?.version,
      });
      setFeedback({
        type: 'success',
        text: `บันทึกผลจับฉลากสาย A เรียบร้อยแล้ว — คู่ A11, A12 และสิทธิ์ชนะบาย (รหัส ${posE}) อัปเดตแบบเรียลไทม์`,
      });
    } catch (err) {
      setFeedback({ type: 'error', text: toThaiFirebaseError(err) });
    } finally {
      setSaving(false);
    }
  };

  const positions = [
    { key: 'A', label: 'ตำแหน่ง A (ทีมเหย้าคู่ A11 เวลา 13:30 น.)', value: posA, setter: setPosA },
    { key: 'C', label: 'ตำแหน่ง C (ทีมเยือนคู่ A11 เวลา 13:30 น.)', value: posC, setter: setPosC },
    { key: 'B', label: 'ตำแหน่ง B (ทีมเหย้าคู่ A12 เวลา 13:50 น.)', value: posB, setter: setPosB },
    { key: 'D', label: 'ตำแหน่ง D (ทีมเยือนคู่ A12 เวลา 13:50 น.)', value: posD, setter: setPosD },
    { key: 'E', label: 'ตำแหน่ง E (ได้รับสิทธิ์ชนะบาย +3 คะแนน)', value: posE, setter: setPosE },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link
          to="/admin"
          className="w-11 h-11 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[#20243A]"
          aria-label="กลับแผงควบคุม"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#20243A]">บันทึกผลจับฉลากสาย A</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            กำหนดทีมสาย A (37, 39, 40, 41, 42) ลงในตำแหน่ง A-E ตามผลการจับฉลากจริง
          </p>
        </div>
      </div>

      {!isSeeded && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-900">
          กรุณากดเตรียมข้อมูลการแข่งขัน 2026 ที่หน้าแผงควบคุมก่อนบันทึกผลจับฉลาก
        </div>
      )}

      {!modifyStatus.allowed && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-sm text-[#DC2626] flex items-start gap-2.5">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{modifyStatus.reason}</span>
        </div>
      )}

      {feedback && (
        <div
          className={`rounded-2xl p-4 text-sm font-medium border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-[#16A34A]'
              : 'bg-red-50 border-red-200 text-[#DC2626]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Position Selectors */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
        {positions.map((pos) => (
          <div key={pos.key} className="space-y-1.5">
            <label htmlFor={`draw-pos-${pos.key}`} className="block text-sm font-semibold text-[#20243A]">
              {pos.label}
            </label>
            <select
              id={`draw-pos-${pos.key}`}
              disabled={!modifyStatus.allowed || saving}
              value={pos.value ?? ''}
              onChange={(e) => pos.setter(e.target.value ? Number(e.target.value) : null)}
              className="w-full px-3.5 py-3 min-h-[48px] rounded-xl border border-[#E2E8F0] bg-white text-sm font-medium text-[#20243A]"
            >
              <option value="">-- เลือกทีมสาย A --</option>
              {GROUP_A_CODES.map((code) => (
                <option key={code} value={code}>
                  รหัส {code}
                </option>
              ))}
            </select>
          </div>
        ))}

        {!validation.valid && (
          <p className="text-xs sm:text-sm text-[#D97706] font-medium">{validation.error}</p>
        )}
      </section>

      {/* Live Preview of Resulting Afternoon Pairings */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
        <h2 className="font-bold text-base text-[#20243A]">ตัวอย่างโปรแกรมรอบบ่ายสาย A</h2>
        <div className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between p-3 rounded-xl bg-[#F2F6F9]">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[#514B9B]">A11 (13:30)</span>
              <span>รหัส {posA ?? '?'} พบ รหัส {posC ?? '?'}</span>
            </div>
            {a11Penalty.eligibleTeam && (
              <span className="text-xs font-medium text-[#D97706]">
                จุดโทษก่อนเกม: รหัส {a11Penalty.eligibleTeam}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-[#F2F6F9]">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[#514B9B]">A12 (13:50)</span>
              <span>รหัส {posB ?? '?'} พบ รหัส {posD ?? '?'}</span>
            </div>
            {a12Penalty.eligibleTeam && (
              <span className="text-xs font-medium text-[#D97706]">
                จุดโทษก่อนเกม: รหัส {a12Penalty.eligibleTeam}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="flex items-center gap-2.5">
              <TeamLogo code={posE} size="xs" />
              <span className="font-semibold text-[#16A34A]">
                A-BYE: รหัส {posE ?? '?'} ได้สิทธิ์ชนะบาย (+3 คะแนน)
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={!validation.valid || !modifyStatus.allowed || saving || !isSeeded}
          onClick={() => setShowConfirm(true)}
          className="w-full min-h-[52px] rounded-xl bg-[#514B9B] hover:bg-[#433e85] disabled:opacity-40 text-white font-semibold text-base flex items-center justify-center gap-2 mt-2"
        >
          <Shuffle className="w-5 h-5" />
          <span>{saving ? 'กำลังบันทึก...' : 'ตรวจสอบและยืนยันผลจับฉลาก'}</span>
        </button>
      </section>

      {/* Confirmation Dialog */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 text-[#514B9B] font-bold">
              <CheckCircle2 className="w-5 h-5" />
              <h3>ยืนยันผลจับฉลากสาย A</h3>
            </div>
            <ul className="text-sm text-[#20243A] space-y-1.5 bg-[#F2F6F9] rounded-xl p-4">
              <li>• คู่ A11 (13:30 น.): รหัส {posA} พบ รหัส {posC}</li>
              <li>• คู่ A12 (13:50 น.): รหัส {posB} พบ รหัส {posD}</li>
              <li className="font-semibold text-[#16A34A]">• ชนะบาย (A-BYE): รหัส {posE}</li>
            </ul>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="flex-1 min-h-[48px] rounded-xl border border-[#E2E8F0] font-medium text-sm"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleConfirmSave}
                className="flex-1 min-h-[48px] rounded-xl bg-[#514B9B] text-white font-semibold text-sm"
              >
                ยืนยันบันทึกผล
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
