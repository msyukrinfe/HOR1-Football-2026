import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  RotateCcw,
  Save,
  Trophy,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCompetition } from '../../context/CompetitionContext';
import type { ResetCompetitionSummary } from '../../lib/competition/engine';
import { toThaiFirebaseError } from '../../lib/firebase/errors';
import {
  completeTournamentTransaction,
  resetCompetitionDataTransaction,
  updateTournamentSettingsTransaction,
} from '../../lib/firebase/service';

const RESET_PHRASE = 'RESET 2026';

export const AdminSettingsPage: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const { season, completion, standings, isSeeded } = useCompetition();

  const [duration, setDuration] = useState<number>(season.matchDurationMinutes ?? 20);
  const [notes, setNotes] = useState<string>(season.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [confirmComplete, setConfirmComplete] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Reset Competition Data modal & verification state
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetAcknowledged, setResetAcknowledged] = useState(false);
  const [resetPhraseInput, setResetPhraseInput] = useState('');
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSummary, setResetSummary] = useState<ResetCompetitionSummary | null>(null);

  useEffect(() => {
    setDuration(season.matchDurationMinutes ?? 20);
    setNotes(season.notes ?? '');
  }, [season]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin || !isSeeded) return;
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
    if (!user || !isAdmin || !isSeeded) return;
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

  const openResetDialog = () => {
    setResetAcknowledged(false);
    setResetPhraseInput('');
    setResetError(null);
    setResetModalOpen(true);
  };

  const closeResetDialog = () => {
    if (resetting) return;
    setResetModalOpen(false);
    setResetAcknowledged(false);
    setResetPhraseInput('');
  };

  const canConfirmReset =
    Boolean(user && isAdmin) &&
    resetAcknowledged &&
    resetPhraseInput.trim() === RESET_PHRASE &&
    !resetting;

  const handleConfirmReset = async () => {
    if (!user || !isAdmin || !canConfirmReset) return;
    setResetting(true);
    setResetError(null);
    setResetSummary(null);
    setFeedback(null);

    try {
      const summary = await resetCompetitionDataTransaction(user.uid);
      setResetModalOpen(false);
      setResetAcknowledged(false);
      setResetPhraseInput('');
      setResetSummary(summary);
      setFeedback({
        type: 'success',
        text: 'รีเซ็ตข้อมูลการแข่งขันเรียบร้อยแล้ว ระบบพร้อมสำหรับการแข่งขันจริง',
      });
    } catch (err) {
      setResetError(toThaiFirebaseError(err));
    } finally {
      setResetting(false);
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
          role="status"
          className={`rounded-2xl p-4 text-sm font-medium border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-[#16A34A]'
              : 'bg-red-50 border-red-200 text-[#DC2626]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Verification Summary After Successful Reset */}
      {resetSummary && (
        <section
          aria-label="สรุปสถานะหลังรีเซ็ตข้อมูล"
          className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-start gap-2.5 text-[#16A34A]">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-bold text-base">
                รีเซ็ตข้อมูลการแข่งขันเรียบร้อยแล้ว ระบบพร้อมสำหรับการแข่งขันจริง
              </h2>
              <p className="text-xs text-emerald-800 mt-0.5">
                ข้อมูลทั้งหมดใต้ฤดูกาล 2026 ถูกรีเซ็ตใน Cloud Firestore เรียบร้อยแล้ว
              </p>
            </div>
          </div>

          <ul className="bg-white rounded-xl border border-emerald-200 p-4 space-y-1.5 text-sm text-[#20243A] tabular-nums">
            <li>• ทีมแข่งขัน: {resetSummary.activeTeams} ทีม</li>
            <li>• โปรแกรมการแข่งขัน: {resetSummary.totalPhysicalMatches} คู่</li>
            <li>• แข่งขันเสร็จแล้ว: {resetSummary.completedPhysicalMatches} คู่</li>
            <li>• กำลังแข่งขัน: {resetSummary.liveMatchesCount} คู่</li>
            <li>
              • คะแนนสะสมทุกทีม: {resetSummary.allTeamsPointsZero ? '0 คะแนน' : 'มีคะแนนค้าง'}
            </li>
            <li>
              • ผลจับฉลากสาย A: {resetSummary.drawStatus === 'PENDING' ? 'ยังไม่กำหนด' : 'กำหนดแล้ว'}
            </li>
            <li>• ผลชนะบาย: {resetSummary.byeConfirmed ? 'ยืนยันแล้ว' : 'รอยืนยัน'}</li>
          </ul>

          <Link
            to="/admin"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl bg-[#514B9B] hover:bg-[#433e85] text-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>กลับไปหน้าแผงควบคุมผู้ดูแลระบบ</span>
          </Link>
        </section>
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
          disabled={saving || resetting || !isSeeded}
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
              disabled={saving || resetting}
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
              disabled={!completion.ready || saving || resetting || !isSeeded}
              onClick={() => setConfirmComplete(true)}
              className="w-full min-h-[52px] rounded-xl bg-[#F47B20] hover:bg-[#df6b15] disabled:opacity-40 text-white font-bold text-base flex items-center justify-center gap-2"
            >
              <Trophy className="w-5 h-5" />
              <span>ปิดการแข่งขันและประกาศทีมชนะเลิศ</span>
            </button>
          </div>
        )}
      </section>

      {/* Danger Zone: Reset Competition Data */}
      {isAdmin && (
        <section className="bg-red-50/40 rounded-2xl border-2 border-red-300 p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-100 text-[#DC2626] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-baseline gap-2">
                <h2 className="font-bold text-base text-[#991B1B]">รีเซ็ตข้อมูลการแข่งขัน</h2>
                <span className="text-xs font-semibold text-[#DC2626] uppercase tracking-wider">
                  Reset Competition Data
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#7F1D1D] mt-1 leading-relaxed">
                ล้างผลการแข่งขันและข้อมูลที่ใช้ทดสอบทั้งหมด เพื่อเตรียมระบบสำหรับการแข่งขันจริง โดยไม่ลบรายชื่อทีม โปรแกรมการแข่งขัน และการตั้งค่าระบบ
              </p>
            </div>
          </div>

          {resetError && !resetModalOpen && (
            <div className="rounded-xl bg-white border border-red-300 p-3 text-xs sm:text-sm text-[#DC2626] font-medium">
              {resetError}
            </div>
          )}

          <button
            type="button"
            disabled={resetting || saving}
            onClick={openResetDialog}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-40 text-white font-semibold text-sm transition-colors"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>{resetting ? 'กำลังรีเซ็ตข้อมูล...' : 'รีเซ็ตข้อมูลการแข่งขัน 2026'}</span>
          </button>
        </section>
      )}

      {/* Tournament Complete Confirmation Modal */}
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

      {/* Reset Competition Data Confirmation Modal */}
      {resetModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-lg bg-white rounded-2xl p-6 space-y-4 shadow-2xl border border-red-200">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-[#DC2626] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 id="reset-dialog-title" className="text-lg font-bold text-[#991B1B]">
                  ยืนยันการรีเซ็ตข้อมูลการแข่งขัน 2026
                </h3>
                <p className="text-xs text-[#64748B]">Reset Competition Data Confirmation</p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs sm:text-sm">
              <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-[#7F1D1D] space-y-1.5">
                <p className="font-semibold">ผลกระทบที่จะเกิดขึ้นทันที:</p>
                <p>• ผลการแข่งขันฟุตบอลทั้ง 27 นัด, จุดโทษก่อนเกม, ผลจับฉลากสาย A และผลชนะบายจะถูกล้างกลับเป็นสถานะก่อนเริ่มแข่ง</p>
                <p>• ตารางคะแนนทั้ง 11 ทีม (สาย A, สาย B และอันดับรวม) จะถูกรีเซ็ตกลับเป็น 0 คะแนน และยกเลิกสถานะแชมป์</p>
              </div>

              <div className="rounded-xl bg-[#F2F6F9] border border-[#E2E8F0] p-3.5 text-[#20243A] space-y-1">
                <p className="font-semibold">ข้อมูลที่จะยังคงอยู่ครบถ้วน:</p>
                <p>• รายชื่อทีมทั้ง 11 รุ่น, โลโก้ทีม, โลโก้งาน, โปรแกรมและเวลาแข่งทั้ง 27 คู่, กติกาการแข่งขัน และการตั้งค่าทั่วไปจะไม่ถูกลบ</p>
                <p>• ข้อมูลของระบบอื่นในฐานข้อมูล (เช่น Darus Care) จะไม่ได้รับผลกระทบใด ๆ</p>
              </div>

              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-amber-900 flex items-center justify-between gap-3">
                <span>แนะนำให้สำรองข้อมูล JSON Backup ก่อนดำเนินการรีเซ็ต</span>
                <Link
                  to="/admin/export"
                  onClick={() => setResetModalOpen(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-900 shrink-0 hover:bg-amber-100"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>ส่งออก JSON</span>
                </Link>
              </div>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer text-xs sm:text-sm text-[#20243A] select-none pt-1">
              <input
                type="checkbox"
                checked={resetAcknowledged}
                disabled={resetting}
                onChange={(e) => setResetAcknowledged(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-[#CBD5E1] text-[#DC2626] focus:ring-[#DC2626]"
              />
              <span>
                ข้าพเจ้าเข้าใจดีว่าผลการแข่งขันทดสอบทั้งหมดภายใต้ฤดูกาล 2026 จะถูกล้างกลับเป็นค่าเริ่มต้นและไม่สามารถย้อนกลับได้
              </span>
            </label>

            <div className="space-y-1.5">
              <label htmlFor="reset-phrase-input" className="block text-xs sm:text-sm font-medium text-[#20243A]">
                พิมพ์ข้อความ <code className="font-mono font-bold text-[#DC2626]">{RESET_PHRASE}</code> เพื่อยืนยัน
              </label>
              <input
                id="reset-phrase-input"
                type="text"
                autoComplete="off"
                disabled={resetting}
                value={resetPhraseInput}
                onChange={(e) => setResetPhraseInput(e.target.value)}
                placeholder={RESET_PHRASE}
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#E2E8F0] font-mono text-sm"
              />
            </div>

            {resetError && (
              <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs sm:text-sm text-[#DC2626] font-medium">
                {resetError}
              </div>
            )}

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                disabled={resetting}
                onClick={closeResetDialog}
                className="flex-1 min-h-[48px] rounded-xl border border-[#E2E8F0] font-medium text-sm text-[#20243A] disabled:opacity-40"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={!canConfirmReset}
                onClick={handleConfirmReset}
                className="flex-1 min-h-[48px] rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-40 text-white font-semibold text-sm"
              >
                {resetting ? 'กำลังรีเซ็ต...' : 'ยืนยันรีเซ็ตข้อมูล'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
