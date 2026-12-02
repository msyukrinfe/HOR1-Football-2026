import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, RotateCcw, Save, Trophy } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCompetition } from '../../context/CompetitionContext';
import { toThaiFirebaseError } from '../../lib/firebase/errors';
import {
  completeTournamentTransaction,
  updateTournamentSettingsTransaction,
} from '../../lib/firebase/service';

export const AdminSettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { season, completion, standings, isSeeded } = useCompetition();

  const [duration, setDuration] = useState<number>(season.matchDurationMinutes ?? 20);
  const [notes, setNotes] = useState<string>(season.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [confirmComplete, setConfirmComplete] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    setDuration(season.matchDurationMinutes ?? 20);
    setNotes(season.notes ?? '');
  }, [season]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isSeeded) return;
    setSaving(true);
    setFeedback(null);
    try {
      await updateTournamentSettingsTransaction({
        actorUid: user.uid,
        matchDurationMinutes: Math.min(120, Math.max(5, Number(duration) || 20)),
        notes: notes.trim(),
      });
      setFeedback({ type: 'success', text: 'บันทึกการตั้งค่าการแข่งขันสำเร็จ' });
    } catch (err) {
      setFeedback({ type: 'error', text: toThaiFirebaseError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteToggle = async (reopen: boolean) => {
    if (!user || !isSeeded) return;
    setConfirmComplete(false);
    setSaving(true);
    setFeedback(null);
    try {
      await completeTournamentTransaction({ actorUid: user.uid, reopen });
      setFeedback({
        type: 'success',
        text: reopen
          ? 'เปิดสถานะการแข่งขันอีกครั้งเรียบร้อยแล้ว'
          : 'ปิดการแข่งขันและประกาศทีมชนะเลิศอย่างเป็นทางการแล้ว',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: toThaiFirebaseError(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/admin"
          className="w-11 h-11 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[#20243A]"
          aria-label="กลับแผงควบคุม"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#20243A]">ตั้งค่าและปิดการแข่งขัน</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            บันทึกเวลาแข่งขันมาตรฐาน หมายเหตุผู้จัดงาน และตรวจสอบความพร้อมปิดทัวร์นาเมนต์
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

      {/* General Settings Form */}
      <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
        <h2 className="font-bold text-base text-[#20243A]">ข้อมูลตั้งค่าทั่วไป</h2>

        <div className="space-y-1.5">
          <label htmlFor="match-duration" className="block text-sm font-medium text-[#20243A]">
            เวลาการแข่งขันอ้างอิงต่อแมตช์ (นาที)
          </label>
          <input
            id="match-duration"
            type="number"
            min={5}
            max={120}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#E2E8F0] text-sm tabular-nums"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="tournament-notes" className="block text-sm font-medium text-[#20243A]">
            ประกาศหรือหมายเหตุเพิ่มเติม (แสดงในหน้าผลสรุป)
          </label>
          <textarea
            id="tournament-notes"
            rows={3}
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="เช่น รางวัลดาวซัลโว หรือประกาศจากคณะกรรมการจัดงาน..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving || !isSeeded}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl bg-[#514B9B] hover:bg-[#433e85] disabled:opacity-40 text-white text-sm font-semibold"
        >
          <Save className="w-4 h-4" />
          <span>บันทึกการตั้งค่า</span>
        </button>
      </form>

      {/* Tournament Completion Gate */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-[#F47B20]" />
          <h2 className="font-bold text-base text-[#20243A]">สรุปปิดการแข่งขันและประกาศแชมป์</h2>
        </div>

        {completion.completed ? (
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-[#16A34A] font-medium flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>
                ปิดการแข่งขันอย่างเป็นทางการแล้ว · ชนะเลิศ: {standings.overall[0]?.teamName} (
                {standings.overall[0]?.points} คะแนน)
              </span>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleCompleteToggle(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D97706] text-[#D97706] text-sm font-semibold"
            >
              <RotateCcw className="w-4 h-4" />
              <span>เปิดสถานะการแข่งขันอีกครั้ง (กรณีต้องแก้ไขผล)</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {completion.reasons.length > 0 ? (
              <div className="bg-[#F2F6F9] rounded-xl p-4 space-y-1.5 text-xs sm:text-sm text-[#64748B]">
                <p className="font-semibold text-[#20243A]">เงื่อนไขที่ยังไม่ครบก่อนปิดการแข่งขัน:</p>
                {completion.reasons.map((r) => (
                  <p key={r}>• {r}</p>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#16A34A] font-medium">
                ครบทั้ง 27 นัดจริงและผลชนะบายแล้ว พร้อมประกาศทีมชนะเลิศ: {standings.overall[0]?.teamName}
              </p>
            )}

            <button
              type="button"
              disabled={!completion.ready || saving || !isSeeded}
              onClick={() => setConfirmComplete(true)}
              className="w-full min-h-[52px] rounded-xl bg-[#F47B20] hover:bg-[#df6b15] disabled:opacity-40 text-white font-bold text-base flex items-center justify-center gap-2"
            >
              <Trophy className="w-5 h-5" />
              <span>ปิดการแข่งขันและประกาศทีมชนะเลิศ</span>
            </button>
          </div>
        )}
      </section>

      {confirmComplete && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-[#20243A]">ยืนยันปิดการแข่งขันอย่างเป็นทางการ?</h3>
            <p className="text-sm text-[#64748B]">
              ระบบจะประกาศให้ <strong className="text-[#20243A]">{standings.overall[0]?.teamName}</strong>{' '}
              เป็นทีมชนะเลิศประจำปี 2569 ในหน้าสรุปผลและตารางคะแนนทันที
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmComplete(false)}
                className="flex-1 min-h-[48px] rounded-xl border border-[#E2E8F0] font-medium text-sm"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => handleCompleteToggle(false)}
                className="flex-1 min-h-[48px] rounded-xl bg-[#F47B20] text-white font-semibold text-sm"
              >
                ยืนยันปิดการแข่งขัน
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
