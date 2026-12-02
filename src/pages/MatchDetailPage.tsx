import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, MapPin } from 'lucide-react';
import { TeamLogo } from '../components/branding/TeamLogo';
import { useCompetition } from '../context/CompetitionContext';
import {
  MATCH_STATUS_LABELS,
  PENALTY_OUTCOME_LABELS,
  TEAM_MAP,
} from '../lib/competition/constants';
import { formatKickoffTime, formatThaiDateTime } from '../lib/utils/format';

export const MatchDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { matches } = useCompetition();

  const match = matches.find((m) => m.id === id);

  if (!match) {
    return (
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-8 text-center space-y-3">
        <p className="text-lg font-bold text-[#20243A]">ไม่พบข้อมูลแมตช์ {id}</p>
        <Link to="/fixtures" className="inline-block text-sm font-medium text-[#514B9B] hover:underline">
          กลับไปหน้าโปรแกรมแข่งขัน
        </Link>
      </div>
    );
  }

  const homeName = match.homeTeamCode
    ? TEAM_MAP[match.homeTeamCode]?.name ?? `รหัส ${match.homeTeamCode}`
    : 'รอผลการจับฉลาก';
  const awayName =
    match.type === 'BYE'
      ? 'ชนะบาย (+3 คะแนน)'
      : match.awayTeamCode
        ? TEAM_MAP[match.awayTeamCode]?.name ?? `รหัส ${match.awayTeamCode}`
        : 'รอผลการจับฉลาก';

  const hasScore =
    match.type !== 'BYE' &&
    match.homeScore !== null &&
    match.awayScore !== null &&
    (match.status === 'LIVE' ||
      match.status === 'HALFTIME' ||
      match.status === 'PAUSED' ||
      match.status === 'FINISHED');

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        to="/fixtures"
        className="inline-flex items-center gap-2 text-sm font-medium text-[#514B9B] hover:underline min-h-[44px]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>กลับไปหน้าโปรแกรมแข่งขัน</span>
      </Link>

      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#64748B]">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#514B9B]">{match.id}</span>
            <span aria-hidden="true">·</span>
            <span>สนาม {match.field}</span>
            <span aria-hidden="true">·</span>
            <span>สาย {match.group}</span>
            <span aria-hidden="true">·</span>
            <span>{match.session === 'MORNING' ? 'รอบเช้า' : 'รอบบ่าย'}</span>
          </div>
          <span
            className={`font-semibold ${
              match.status === 'LIVE'
                ? 'text-[#DC2626]'
                : match.finalized
                  ? 'text-[#16A34A]'
                  : 'text-[#64748B]'
            }`}
          >
            {MATCH_STATUS_LABELS[match.status]}
          </span>
        </div>

        {match.type === 'BYE' ? (
          <div className="flex flex-col items-center text-center py-4 space-y-3">
            <TeamLogo code={match.homeTeamCode} size="xl" />
            <h1 className="text-2xl font-bold text-[#20243A]">{homeName}</h1>
            <p className="text-sm text-[#64748B]">
              ได้รับสิทธิ์ชนะบายสาย A (ตำแหน่ง E) ·{' '}
              <strong className="text-[#16A34A]">
                {match.finalized ? 'ยืนยัน +3 คะแนนแล้ว' : 'รอจับฉลากและยืนยันผล'}
              </strong>
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
            <div className="flex flex-col items-center text-center gap-2.5">
              {match.homeTeamCode ? (
                <Link to={`/teams/${match.homeTeamCode}`} className="group flex flex-col items-center gap-2">
                  <TeamLogo code={match.homeTeamCode} size="xl" />
                  <span className="font-heading font-bold text-lg text-[#20243A] group-hover:text-[#514B9B]">
                    {homeName}
                  </span>
                </Link>
              ) : (
                <>
                  <TeamLogo code={null} size="xl" />
                  <span className="font-heading font-bold text-lg text-[#64748B]">{homeName}</span>
                </>
              )}
            </div>

            <div className="text-center px-2">
              {hasScore ? (
                <div className="font-score text-5xl sm:text-6xl font-extrabold text-[#20243A] tabular-nums leading-none">
                  {match.homeScore}
                  <span className="mx-2 text-[#64748B]">-</span>
                  {match.awayScore}
                </div>
              ) : (
                <span className="font-score text-3xl font-bold text-[#64748B]">VS</span>
              )}
            </div>

            <div className="flex flex-col items-center text-center gap-2.5">
              {match.awayTeamCode ? (
                <Link to={`/teams/${match.awayTeamCode}`} className="group flex flex-col items-center gap-2">
                  <TeamLogo code={match.awayTeamCode} size="xl" />
                  <span className="font-heading font-bold text-lg text-[#20243A] group-hover:text-[#514B9B]">
                    {awayName}
                  </span>
                </Link>
              ) : (
                <>
                  <TeamLogo code={null} size="xl" />
                  <span className="font-heading font-bold text-lg text-[#64748B]">{awayName}</span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Match Details Breakdown */}
        <div className="border-t border-[#E2E8F0] pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-[#514B9B] mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-[#64748B]">กำหนดการแข่งขัน</p>
              <p className="font-medium text-[#20243A] tabular-nums">
                {match.type === 'BYE'
                  ? 'รอบบ่าย (ไม่มีเวลาคิกออฟ)'
                  : `6 ธันวาคม 2569 เวลา ${formatKickoffTime(match.scheduledKickoff)} น.`}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-[#514B9B] mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-[#64748B]">เวลาเริ่มแข่งจริง / ยืนยันผล</p>
              <p className="font-medium text-[#20243A] tabular-nums">
                เริ่ม: {formatThaiDateTime(match.actualStartedAt)}
              </p>
              {match.finalizedAt && (
                <p className="text-xs text-[#16A34A] tabular-nums">
                  ยืนยันผล: {formatThaiDateTime(match.finalizedAt)}
                </p>
              )}
            </div>
          </div>

          {match.type !== 'BYE' && (
            <div className="sm:col-span-2 bg-[#F2F6F9] rounded-xl p-4 space-y-1.5">
              <p className="text-xs font-semibold text-[#20243A]">
                รายละเอียดประตูและสิทธิ์จุดโทษก่อนเกม (ห่างรุ่น ≥ 4 ปี)
              </p>
              {match.penaltyEligibleTeam !== null ? (
                <>
                  <p className="text-sm text-[#D97706] font-medium">
                    ทีมที่ได้สิทธิ์ยิงจุดโทษก่อนเกม: รหัส {match.penaltyEligibleTeam} · สถานะ:{' '}
                    {PENALTY_OUTCOME_LABELS[match.penaltyOutcome]}
                  </p>
                  <p className="text-xs text-[#64748B] tabular-nums">
                    ประตูในเวลาปกติ: {match.homeNormalGoals} - {match.awayNormalGoals} · ประตูจากจุดโทษก่อนเกม:{' '}
                    {match.penaltyGoal}
                  </p>
                  {match.penaltyReason && (
                    <p className="text-xs text-[#64748B]">หมายเหตุ: {match.penaltyReason}</p>
                  )}
                </>
              ) : (
                <p className="text-xs text-[#64748B]">
                  ไม่มีสิทธิ์จุดโทษก่อนเกม (ระยะห่างรุ่นน้อยกว่า 4 ปี)
                </p>
              )}
            </div>
          )}

          {match.finalized && (
            <div className="sm:col-span-2 flex items-center gap-2 text-sm text-[#16A34A] font-medium">
              <CheckCircle2 className="w-4 h-4" />
              <span>ผลการแข่งขันได้รับการยืนยันอย่างเป็นทางการและคำนวณเข้าตารางคะแนนแล้ว</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
