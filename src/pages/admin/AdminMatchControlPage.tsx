import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { TeamLogo } from '../../components/branding/TeamLogo';
import { useAuth } from '../../context/AuthContext';
import { useCompetition } from '../../context/CompetitionContext';
import {
  MATCH_STATUS_LABELS,
  PENALTY_OUTCOME_LABELS,
  TEAM_MAP,
} from '../../lib/competition/constants';
import { calculateMatchScore } from '../../lib/competition/engine';
import { toThaiFirebaseError } from '../../lib/firebase/errors';
import { updateMatchInTransaction } from '../../lib/firebase/service';
import type { MatchStatus, PenaltyOutcome } from '../../lib/types/competition';
import { formatKickoffTime, formatThaiDateTime } from '../../lib/utils/format';

export const AdminMatchControlPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { matches, isSeeded } = useCompetition();

  const match = matches.find((m) => m.id === id);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [confirmFinalize, setConfirmFinalize] = useState(false);
  const [confirmReopen, setConfirmReopen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [penaltyReason, setPenaltyReason] = useState('');

  if (!match) {
    return (
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 text-center space-y-3">
        <p className="font-bold text-[#20243A]">ไม่พบแมตช์ {id}</p>
        <Link to="/admin/matches" className="text-sm text-[#514B9B] underline">
          กลับหน้ารายการแมตช์
        </Link>
      </div>
    );
  }

  if (match.type === 'BYE') {
    return (
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 text-center space-y-3">
        <p className="font-bold text-[#20243A]">รายการนี้เป็นการชนะบาย (A-BYE)</p>
        <Link
          to="/admin/bye"
          className="inline-flex px-4 py-2.5 rounded-xl bg-[#514B9B] text-white text-sm font-medium"
        >
          ไปหน้ายืนยันผลชนะบาย
        </Link>
      </div>
    );
  }

  const runMutation = async (
    label: string,
    updater: Parameters<typeof updateMatchInTransaction>[0]['updater'],
    recalculateStandings = false
  ) => {
    if (!user || saving) return;
    if (!isSeeded) {
      setFeedback({
        type: 'error',
        text: 'กรุณาเริ่มต้นข้อมูลฤดูกาล 2026 ที่หน้าแผงควบคุมก่อนบันทึกผล',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await updateMatchInTransaction({
        matchId: match.id,
        expectedVersion: match.version,
        actorUid: user.uid,
        updater,
        recalculateStandings,
      });
      setFeedback({ type: 'success', text: `${label}สำเร็จและบันทึกเข้าสู่ระบบแล้ว` });
    } catch (err) {
      setFeedback({ type: 'error', text: toThaiFirebaseError(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = (nextStatus: MatchStatus) => {
    if (match.finalized) return;
    const nowIso = new Date().toISOString();
    runMutation(`เปลี่ยนสถานะเป็น "${MATCH_STATUS_LABELS[nextStatus]}"`, (cur) => ({
      status: nextStatus,
      actualStartedAt: cur.actualStartedAt ?? (nextStatus === 'LIVE' ? nowIso : null),
      finishedAt: nextStatus === 'FINISHED' ? nowIso : cur.finishedAt ?? null,
    }));
  };

  const handleAdjustGoal = (side: 'home' | 'away', delta: 1 | -1) => {
    if (match.finalized) return;
    runMutation(delta > 0 ? 'เพิ่มประตู' : 'ลดประตู', (cur) => {
      const nextHomeNormal =
        side === 'home' ? Math.max(0, cur.homeNormalGoals + delta) : cur.homeNormalGoals;
      const nextAwayNormal =
        side === 'away' ? Math.max(0, cur.awayNormalGoals + delta) : cur.awayNormalGoals;
      const computed = calculateMatchScore({
        homeNormalGoals: nextHomeNormal,
        awayNormalGoals: nextAwayNormal,
        homeCode: cur.homeTeamCode,
        awayCode: cur.awayTeamCode,
        penaltyEligibleTeam: cur.penaltyEligibleTeam,
        penaltyOutcome: cur.penaltyOutcome,
      });
      return {
        homeNormalGoals: nextHomeNormal,
        awayNormalGoals: nextAwayNormal,
        homeScore: computed.homeScore,
        awayScore: computed.awayScore,
        penaltyGoal: computed.penaltyGoal,
        status: cur.status === 'SCHEDULED' ? 'LIVE' : cur.status,
        actualStartedAt: cur.actualStartedAt ?? new Date().toISOString(),
      };
    });
  };

  const handlePenaltyOutcome = (outcome: PenaltyOutcome) => {
    if (match.finalized || match.penaltyEligibleTeam === null) return;
    runMutation(`บันทึกจุดโทษก่อนเกม (${PENALTY_OUTCOME_LABELS[outcome]})`, (cur) => {
      const computed = calculateMatchScore({
        homeNormalGoals: cur.homeNormalGoals,
        awayNormalGoals: cur.awayNormalGoals,
        homeCode: cur.homeTeamCode,
        awayCode: cur.awayTeamCode,
        penaltyEligibleTeam: cur.penaltyEligibleTeam,
        penaltyOutcome: outcome,
      });
      return {
        penaltyOutcome: outcome,
        penaltyReason: outcome === 'WAIVED' ? penaltyReason.trim() || 'สละสิทธิ์' : null,
        homeScore: computed.homeScore,
        awayScore: computed.awayScore,
        penaltyGoal: computed.penaltyGoal,
      };
    });
  };

  const handleFinalizeMatch = async () => {
    setConfirmFinalize(false);
    const nowIso = new Date().toISOString();
    await runMutation(
      'ยืนยันผลทางการและคำนวณตารางคะแนนใหม่',
      (cur) => {
        const computed = calculateMatchScore({
          homeNormalGoals: cur.homeNormalGoals,
          awayNormalGoals: cur.awayNormalGoals,
          homeCode: cur.homeTeamCode,
          awayCode: cur.awayTeamCode,
          penaltyEligibleTeam: cur.penaltyEligibleTeam,
          penaltyOutcome: cur.penaltyOutcome,
        });
        return {
          status: 'FINISHED',
          finalized: true,
          finishedAt: cur.finishedAt ?? nowIso,
          finalizedAt: nowIso,
          homeScore: computed.homeScore,
          awayScore: computed.awayScore,
          penaltyGoal: computed.penaltyGoal,
        };
      },
      true
    );
  };

  const handleReopenMatch = async () => {
    if (!reopenReason.trim()) return;
    setConfirmReopen(false);
    await runMutation(
      'ปลดล็อกผลการแข่งขันเพื่อแก้ไข',
      () => ({
        status: 'LIVE',
        finalized: false,
        finalizedAt: null,
        correctionReason: reopenReason.trim(),
      }),
      true
    );
    setReopenReason('');
  };

  const teamsAssigned = match.homeTeamCode !== null && match.awayTeamCode !== null;
  const displayHomeScore = match.homeScore ?? 0;
  const displayAwayScore = match.awayScore ?? 0;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          to={`/admin/matches?field=${match.field}`}
          className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#20243A]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>สนาม {match.field}</span>
        </Link>
        <div className="text-right text-xs text-[#64748B]">
          <span className="font-bold text-[#514B9B]">{match.id}</span> · สาย {match.group} ·{' '}
          <span className="tabular-nums">{formatKickoffTime(match.scheduledKickoff)} น.</span>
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

      {!teamsAssigned && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-900">
          แมตช์นี้ยังไม่มีทีมแข่งขัน กรุณาบันทึกผลจับฉลากสาย A ที่หน้า{' '}
          <Link to="/admin/draw" className="font-bold underline">
            บันทึกผลจับฉลากสาย A
          </Link>{' '}
          ก่อนเริ่มการแข่งขัน
        </div>
      )}

      {/* Scoreboard & +/- Touch Controls */}
      <section className="bg-white rounded-3xl border border-[#E2E8F0] p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between">
          <span
            className={`text-sm font-bold ${
              match.status === 'LIVE'
                ? 'text-[#DC2626]'
                : match.finalized
                  ? 'text-[#16A34A]'
                  : 'text-[#64748B]'
            }`}
          >
            สถานะ: {MATCH_STATUS_LABELS[match.status]}
          </span>
          <span className="text-xs text-[#64748B] tabular-nums">v{match.version}</span>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="flex flex-col items-center text-center gap-2">
            <TeamLogo code={match.homeTeamCode} size="lg" />
            <span className="font-heading font-bold text-base sm:text-lg">
              {match.homeTeamCode ? TEAM_MAP[match.homeTeamCode]?.name : 'รอจับฉลาก'}
            </span>
          </div>

          <div className="font-score text-5xl sm:text-6xl font-extrabold text-[#20243A] tabular-nums px-2">
            {displayHomeScore} - {displayAwayScore}
          </div>

          <div className="flex flex-col items-center text-center gap-2">
            <TeamLogo code={match.awayTeamCode} size="lg" />
            <span className="font-heading font-bold text-base sm:text-lg">
              {match.awayTeamCode ? TEAM_MAP[match.awayTeamCode]?.name : 'รอจับฉลาก'}
            </span>
          </div>
        </div>

        {/* Outdoor Large Goal Buttons */}
        <div className="grid grid-cols-2 gap-4 pt-2">
          <div className="space-y-2">
            <p className="text-xs text-center text-[#64748B] font-medium">
              ประตูเวลาปกติ ({match.homeNormalGoals})
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={saving || match.finalized || !teamsAssigned || match.homeNormalGoals <= 0}
                onClick={() => handleAdjustGoal('home', -1)}
                className="min-h-[56px] rounded-2xl border border-[#E2E8F0] bg-[#F2F6F9] hover:bg-[#E2E8F0] disabled:opacity-40 flex items-center justify-center text-[#20243A] font-bold"
                aria-label="ลดประตูทีมเหย้า"
              >
                <Minus className="w-6 h-6" />
              </button>
              <button
                type="button"
                disabled={saving || match.finalized || !teamsAssigned}
                onClick={() => handleAdjustGoal('home', 1)}
                className="min-h-[56px] rounded-2xl bg-[#514B9B] hover:bg-[#433e85] disabled:opacity-40 flex items-center justify-center text-white font-bold text-lg"
                aria-label="เพิ่มประตูทีมเหย้า"
              >
                <Plus className="w-6 h-6" />
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs text-center text-[#64748B] font-medium">
              ประตูเวลาปกติ ({match.awayNormalGoals})
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={saving || match.finalized || !teamsAssigned || match.awayNormalGoals <= 0}
                onClick={() => handleAdjustGoal('away', -1)}
                className="min-h-[56px] rounded-2xl border border-[#E2E8F0] bg-[#F2F6F9] hover:bg-[#E2E8F0] disabled:opacity-40 flex items-center justify-center text-[#20243A] font-bold"
                aria-label="ลดประตูทีมเยือน"
              >
                <Minus className="w-6 h-6" />
              </button>
              <button
                type="button"
                disabled={saving || match.finalized || !teamsAssigned}
                onClick={() => handleAdjustGoal('away', 1)}
                className="min-h-[56px] rounded-2xl bg-[#4979B9] hover:bg-[#3b66a0] disabled:opacity-40 flex items-center justify-center text-white font-bold text-lg"
                aria-label="เพิ่มประตูทีมเยือน"
              >
                <Plus className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Pre-Match Special Penalty Controls */}
      {match.penaltyEligibleTeam !== null && (
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
          <div>
            <h2 className="font-bold text-base text-[#D97706]">
              สิทธิ์จุดโทษก่อนเกม: รหัส {match.penaltyEligibleTeam} (1 ครั้ง)
            </h2>
            <p className="text-xs text-[#64748B]">
              สถานะปัจจุบัน: {PENALTY_OUTCOME_LABELS[match.penaltyOutcome]} · ประตูพิเศษ: {match.penaltyGoal}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={saving || match.finalized || !teamsAssigned}
              onClick={() => handlePenaltyOutcome('SCORED')}
              className={`min-h-[48px] rounded-xl text-sm font-semibold border transition-colors ${
                match.penaltyOutcome === 'SCORED'
                  ? 'bg-[#16A34A] text-white border-[#16A34A]'
                  : 'bg-white text-[#20243A] border-[#E2E8F0] hover:bg-[#F2F6F9]'
              }`}
            >
              ยิงเข้า (+1 ประตู)
            </button>
            <button
              type="button"
              disabled={saving || match.finalized || !teamsAssigned}
              onClick={() => handlePenaltyOutcome('MISSED')}
              className={`min-h-[48px] rounded-xl text-sm font-semibold border transition-colors ${
                match.penaltyOutcome === 'MISSED'
                  ? 'bg-[#20243A] text-white border-[#20243A]'
                  : 'bg-white text-[#20243A] border-[#E2E8F0] hover:bg-[#F2F6F9]'
              }`}
            >
              ยิงไม่เข้า (0 ประตู)
            </button>
            <button
              type="button"
              disabled={saving || match.finalized || !teamsAssigned}
              onClick={() => handlePenaltyOutcome('PENDING')}
              className={`min-h-[48px] rounded-xl text-sm font-medium border transition-colors ${
                match.penaltyOutcome === 'PENDING'
                  ? 'bg-[#D97706] text-white border-[#D97706]'
                  : 'bg-white text-[#64748B] border-[#E2E8F0]'
              }`}
            >
              รอผลจุดโทษ
            </button>
            <button
              type="button"
              disabled={saving || match.finalized || !teamsAssigned}
              onClick={() => handlePenaltyOutcome('WAIVED')}
              className={`min-h-[48px] rounded-xl text-sm font-medium border transition-colors ${
                match.penaltyOutcome === 'WAIVED'
                  ? 'bg-[#64748B] text-white border-[#64748B]'
                  : 'bg-white text-[#64748B] border-[#E2E8F0]'
              }`}
            >
              สละสิทธิ์ (Waived)
            </button>
          </div>

          {!match.finalized && (
            <input
              type="text"
              value={penaltyReason}
              onChange={(e) => setPenaltyReason(e.target.value)}
              placeholder="เหตุผลเพิ่มเติม (ถ้าสละสิทธิ์)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm"
            />
          )}
        </section>
      )}

      {/* Match Lifecycle Controls */}
      {!match.finalized ? (
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-3">
          <h2 className="font-bold text-base text-[#20243A]">ควบคุมสถานะการแข่งขัน</h2>

          <div className="grid grid-cols-2 gap-2.5">
            {(match.status === 'SCHEDULED' || match.status === 'POSTPONED') && (
              <button
                type="button"
                disabled={saving || !teamsAssigned}
                onClick={() => handleStatusChange('LIVE')}
                className="col-span-2 min-h-[52px] rounded-xl bg-[#16A34A] hover:bg-[#15803d] disabled:opacity-50 text-white font-semibold text-base flex items-center justify-center gap-2"
              >
                <Play className="w-5 h-5" />
                <span>เริ่มแข่งขัน (LIVE)</span>
              </button>
            )}

            {match.status === 'LIVE' && (
              <>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleStatusChange('HALFTIME')}
                  className="min-h-[48px] rounded-xl bg-[#D97706] text-white font-semibold text-sm flex items-center justify-center gap-2"
                >
                  <Pause className="w-4 h-4" />
                  <span>พักครึ่ง</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleStatusChange('PAUSED')}
                  className="min-h-[48px] rounded-xl bg-[#64748B] text-white font-semibold text-sm flex items-center justify-center gap-2"
                >
                  <Pause className="w-4 h-4" />
                  <span>หยุดชั่วคราว</span>
                </button>
              </>
            )}

            {(match.status === 'HALFTIME' || match.status === 'PAUSED') && (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleStatusChange('LIVE')}
                className="col-span-2 min-h-[52px] rounded-xl bg-[#16A34A] text-white font-semibold text-base flex items-center justify-center gap-2"
              >
                <Play className="w-5 h-5" />
                <span>แข่งต่อ (Resume LIVE)</span>
              </button>
            )}

            {match.status === 'SCHEDULED' && (
              <button
                type="button"
                disabled={saving || !teamsAssigned}
                onClick={() => handleStatusChange('POSTPONED')}
                className="col-span-2 min-h-[44px] rounded-xl border border-[#E2E8F0] text-[#64748B] font-medium text-sm"
              >
                เลื่อนการแข่งขันชั่วคราว
              </button>
            )}
          </div>

          <div className="pt-3 border-t border-[#E2E8F0]">
            <button
              type="button"
              disabled={saving || !teamsAssigned || match.status === 'WAITING_DRAW'}
              onClick={() => setConfirmFinalize(true)}
              className="w-full min-h-[54px] rounded-2xl bg-[#F47B20] hover:bg-[#df6b15] disabled:opacity-40 text-white font-bold text-base flex items-center justify-center gap-2 shadow-sm"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>จบแมตช์และยืนยันผลทางการ</span>
            </button>
            <p className="text-xs text-[#64748B] text-center mt-2">
              คะแนนในตารางอันดับรวมจะคำนวณใหม่เมื่อกดยืนยันผลทางการแล้วเท่านั้น
            </p>
          </div>
        </section>
      ) : (
        <section className="bg-white rounded-2xl border border-[#16A34A]/40 p-5 space-y-3">
          <div className="flex items-center gap-2 text-[#16A34A] font-bold">
            <Lock className="w-5 h-5" />
            <span>แมตช์นี้ยืนยันผลทางการและล็อกแล้ว</span>
          </div>
          <p className="text-xs text-[#64748B] tabular-nums">
            ยืนยันเมื่อ: {formatThaiDateTime(match.finalizedAt)}
          </p>
          <button
            type="button"
            disabled={saving}
            onClick={() => setConfirmReopen(true)}
            className="w-full min-h-[48px] rounded-xl border border-[#D97706] text-[#D97706] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-amber-50"
          >
            <RotateCcw className="w-4 h-4" />
            <span>ปลดล็อกเพื่อแก้ไขผลย้อนหลัง</span>
          </button>
        </section>
      )}

      {/* Explicit Finalize Confirmation Modal */}
      {confirmFinalize && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-[#20243A]">ยืนยันจบแมตช์ {match.id} อย่างเป็นทางการ?</h3>
            <div className="bg-[#F2F6F9] rounded-xl p-4 text-center">
              <p className="text-sm text-[#64748B]">สกอร์สุดท้ายที่จะบันทึกเข้าตารางคะแนน</p>
              <p className="font-score text-4xl font-extrabold text-[#20243A] mt-1 tabular-nums">
                รหัส {match.homeTeamCode} {displayHomeScore} - {displayAwayScore} รหัส {match.awayTeamCode}
              </p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmFinalize(false)}
                className="flex-1 min-h-[48px] rounded-xl border border-[#E2E8F0] font-medium text-sm"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleFinalizeMatch}
                className="flex-1 min-h-[48px] rounded-xl bg-[#16A34A] text-white font-semibold text-sm"
              >
                ยืนยันผลทางการ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Explicit Reopen / Correction Modal */}
      {confirmReopen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 text-[#D97706] font-bold">
              <AlertTriangle className="w-5 h-5" />
              <h3>ยืนยันการปลดล็อกแก้ไขผล {match.id}</h3>
            </div>
            <p className="text-xs text-[#64748B]">
              ระบบจะถอดคะแนนของแมตช์นี้ออกจากตารางอันดับชั่วคราว จนกว่าคุณจะแก้ไขและกดยืนยันผลใหม่อีกครั้ง
            </p>
            <input
              type="text"
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              placeholder="ระบุเหตุผลการแก้ไข (จำเป็น)"
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#E2E8F0] text-sm"
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmReopen(false)}
                className="flex-1 min-h-[48px] rounded-xl border border-[#E2E8F0] font-medium text-sm"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={!reopenReason.trim()}
                onClick={handleReopenMatch}
                className="flex-1 min-h-[48px] rounded-xl bg-[#D97706] disabled:opacity-40 text-white font-semibold text-sm"
              >
                ยืนยันปลดล็อก
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
