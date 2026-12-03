import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Award, CheckCircle2 } from 'lucide-react';
import { TeamLogo } from '../../components/branding/TeamLogo';
import { useAuth } from '../../context/AuthContext';
import { useCompetition } from '../../context/CompetitionContext';
import { toThaiFirebaseError } from '../../lib/firebase/errors';
import { confirmGroupAByeTransaction } from '../../lib/firebase/service';

export const AdminByePage: React.FC = () => {
  const { user } = useAuth();
  const { draw, matches, isSeeded } = useCompetition();

  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const byeMatch = matches.find((m) => m.id === 'A-BYE' || m.type === 'BYE');
  const byeTeam = draw?.positionE ?? byeMatch?.homeTeamCode ?? null;
  const alreadyConfirmed = Boolean(draw?.byeConfirmed || byeMatch?.finalized);

  const handleConfirmBye = async () => {
    if (!user) return;
    setConfirmOpen(false);
    setSaving(true);
    setFeedback(null);
    try {
      await confirmGroupAByeTransaction(user.uid, draw?.version);
      setFeedback({
        type: 'success',
        text: `ยืนยันผลชนะบายสำหรับรหัส ${byeTeam} สำเร็จ (+3 คะแนนเข้าตารางอันดับแล้ว)`,
      });
    } catch (err) {
      setFeedback({ type: 'error', text: toThaiFirebaseError(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link
          to="/admin"
          className="w-11 h-11 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[#20243A]"
          aria-label="กลับแผงควบคุม"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#20243A]">ยืนยันผลชนะบายสาย A</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            มอบ 3 คะแนน (นับเป็นชนะ 1 นัด) ให้ทีมตำแหน่ง E จากการจับฉลากสาย A
          </p>
        </div>
      </div>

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

      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 text-center space-y-4">
        {byeTeam ? (
          <>
            <div className="flex justify-center">
              <TeamLogo code={byeTeam} size="xl" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#514B9B]">ทีมที่ได้ตำแหน่ง E (A-BYE)</p>
              <h2 className="text-2xl font-bold text-[#20243A] mt-1">รหัส {byeTeam}</h2>
              <p className="text-sm text-[#64748B] mt-1">
                นับผล 1 นัด (ชนะ 1 · +3 คะแนน · ไม่เพิ่มประตูได้เสียสมมติ)
              </p>
            </div>

            {alreadyConfirmed ? (
              <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 text-[#16A34A] font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>ยืนยันผลชนะบายเรียบร้อยแล้ว (ไม่สามารถให้ซ้ำได้)</span>
              </div>
            ) : (
              <button
                type="button"
                disabled={saving || !isSeeded}
                onClick={() => setConfirmOpen(true)}
                className="w-full min-h-[52px] rounded-xl bg-[#16A34A] hover:bg-[#15803d] disabled:opacity-40 text-white font-bold text-base flex items-center justify-center gap-2"
              >
                <Award className="w-5 h-5" />
                <span>{saving ? 'กำลังยืนยัน...' : 'ยืนยันผลชนะบาย (+3 คะแนน)'}</span>
              </button>
            )}
          </>
        ) : (
          <div className="space-y-3 py-4">
            <p className="text-sm text-[#64748B]">
              ยังไม่ได้บันทึกผลจับฉลากสาย A จึงยังไม่ทราบทีมตำแหน่ง E
            </p>
            <Link
              to="/admin/draw"
              className="inline-flex px-4 py-2.5 min-h-[44px] rounded-xl bg-[#514B9B] text-white text-sm font-medium"
            >
              ไปหน้าบันทึกผลจับฉลากสาย A
            </Link>
          </div>
        )}
      </section>

      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-[#20243A]">ยืนยันให้คะแนนชนะบายแก่รหัส {byeTeam}?</h3>
            <p className="text-sm text-[#64748B]">
              ระบบจะเพิ่ม 3 คะแนน (ชนะ 1 นัด) ให้แก่ทีมรหัส {byeTeam} เพียงครั้งเดียวและอัปเดตตารางคะแนนทันที
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="flex-1 min-h-[48px] rounded-xl border border-[#E2E8F0] font-medium text-sm"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleConfirmBye}
                className="flex-1 min-h-[48px] rounded-xl bg-[#16A34A] text-white font-semibold text-sm"
              >
                ยืนยัน (+3 คะแนน)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
