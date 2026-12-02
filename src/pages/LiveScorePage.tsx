import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, PauseCircle, Radio, CalendarDays } from 'lucide-react';
import { TeamLogo } from '../components/branding/TeamLogo';
import { useCompetition } from '../context/CompetitionContext';
import { MATCH_STATUS_LABELS, TEAM_MAP } from '../lib/competition/constants';
import type { MatchData } from '../lib/types/competition';
import { formatKickoffTime, formatThaiDateTime, getElapsedMinutes } from '../lib/utils/format';

export const LiveScorePage: React.FC = () => {
  const { matches, loading } = useCompetition();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);

  const physicalMatches = matches
    .filter((m) => m.type !== 'BYE')
    .sort((a, b) => a.matchNumber - b.matchNumber);

  const getFieldState = (field: 1 | 2) => {
    const fieldMatches = physicalMatches.filter((m) => m.field === field);
    const active = fieldMatches.find(
      (m) => m.status === 'LIVE' || m.status === 'HALFTIME' || m.status === 'PAUSED'
    );
    const next = fieldMatches.find((m) => m.status === 'SCHEDULED' || m.status === 'POSTPONED');
    const latestFinished = [...fieldMatches]
      .reverse()
      .find((m) => m.finalized && m.status === 'FINISHED');
    return { active, next, latestFinished };
  };

  const f1 = getFieldState(1);
  const f2 = getFieldState(2);

  const renderFieldBoard = (
    field: 1 | 2,
    groupLabel: string,
    state: { active?: MatchData; next?: MatchData; latestFinished?: MatchData }
  ) => {
    const match = state.active;
    const elapsed = match?.status === 'LIVE' ? getElapsedMinutes(match.actualStartedAt, nowMs) : null;

    return (
      <section className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center justify-between gap-3 bg-[#F2F6F9]/60">
          <div>
            <h2 className="font-heading font-bold text-base sm:text-lg text-[#20243A]">
              สนาม {field} · {groupLabel}
            </h2>
          </div>
          {match ? (
            <span
              className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold ${
                match.status === 'LIVE' ? 'text-[#DC2626]' : 'text-[#D97706]'
              }`}
            >
              {match.status === 'LIVE' ? (
                <Radio className="w-4 h-4" />
              ) : (
                <PauseCircle className="w-4 h-4" />
              )}
              <span>{MATCH_STATUS_LABELS[match.status]}</span>
              {elapsed !== null && <span className="tabular-nums">({elapsed}&apos;)</span>}
            </span>
          ) : (
            <span className="text-xs sm:text-sm text-[#64748B]">ยังไม่มีคู่กำลังแข่ง</span>
          )}
        </div>

        <div className="p-5 sm:p-6">
          {loading ? (
            <div className="h-44 bg-[#F2F6F9] rounded-xl animate-pulse" />
          ) : match ? (
            <Link to={`/matches/${match.id}`} className="block group">
              <div className="flex items-center justify-between text-xs text-[#64748B] mb-4">
                <span>แมตช์ {match.id}</span>
                <span className="tabular-nums">
                  กำหนดเตะ {formatKickoffTime(match.scheduledKickoff)} น.
                </span>
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-5">
                <div className="flex flex-col items-center text-center gap-2">
                  <TeamLogo code={match.homeTeamCode} size="lg" />
                  <span className="font-heading font-bold text-base sm:text-lg text-[#20243A] group-hover:text-[#514B9B]">
                    {match.homeTeamCode ? TEAM_MAP[match.homeTeamCode]?.name : 'รอจับฉลาก'}
                  </span>
                </div>

                <div className="text-center px-2">
                  <div className="font-score text-5xl sm:text-6xl font-extrabold text-[#20243A] tabular-nums leading-none">
                    {match.homeScore ?? 0}
                    <span className="mx-2 text-[#64748B]">:</span>
                    {match.awayScore ?? 0}
                  </div>
                </div>

                <div className="flex flex-col items-center text-center gap-2">
                  <TeamLogo code={match.awayTeamCode} size="lg" />
                  <span className="font-heading font-bold text-base sm:text-lg text-[#20243A] group-hover:text-[#514B9B]">
                    {match.awayTeamCode ? TEAM_MAP[match.awayTeamCode]?.name : 'รอจับฉลาก'}
                  </span>
                </div>
              </div>

              {match.penaltyEligibleTeam !== null && (
                <p className="mt-4 text-center text-xs sm:text-sm font-medium text-[#D97706]">
                  สิทธิ์จุดโทษก่อนเกม: รหัส {match.penaltyEligibleTeam}
                  {match.penaltyOutcome === 'SCORED' && ' (ยิงเข้า +1)'}
                  {match.penaltyOutcome === 'MISSED' && ' (ยิงไม่เข้า)'}
                </p>
              )}

              <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748B]">
                <span>อัปเดตล่าสุด</span>
                <span className="tabular-nums">{formatThaiDateTime(match.updatedAt)}</span>
              </div>
            </Link>
          ) : (
            <div className="py-8 text-center space-y-3">
              <div className="mx-auto w-11 h-11 rounded-full bg-[#F2F6F9] flex items-center justify-center text-[#64748B]">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="font-medium text-[#20243A]">สนาม {field} ยังไม่ได้เริ่มการแข่งขัน</p>
                {state.next ? (
                  <p className="text-sm text-[#64748B] mt-1">
                    คู่ถัดไป ({state.next.id} · {formatKickoffTime(state.next.scheduledKickoff)} น.):{' '}
                    <strong className="text-[#20243A]">
                      รหัส {state.next.homeTeamCode ?? '?'} พบ รหัส {state.next.awayTeamCode ?? '?'}
                    </strong>
                  </p>
                ) : (
                  <p className="text-sm text-[#64748B] mt-1">
                    แข่งขันครบทุกคู่ในสนาม {field} แล้ว
                  </p>
                )}
              </div>
              {state.latestFinished && (
                <Link
                  to={`/matches/${state.latestFinished.id}`}
                  className="inline-block text-xs font-medium text-[#514B9B] hover:underline pt-1"
                >
                  ผลล่าสุด ({state.latestFinished.id}): รหัส {state.latestFinished.homeTeamCode}{' '}
                  {state.latestFinished.homeScore} - {state.latestFinished.awayScore} รหัส{' '}
                  {state.latestFinished.awayTeamCode}
                </Link>
              )}
            </div>
          )}
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#20243A]">รายงานผลสดทั้ง 2 สนาม</h1>
          <p className="text-sm text-[#64748B]">
            อัปเดตคะแนนและสถานะการแข่งขันแบบเรียลไทม์พร้อมกันทั้งสนาม 1 และสนาม 2
          </p>
        </div>
        <Link
          to="/fixtures"
          className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-xl bg-white border border-[#E2E8F0] text-sm font-medium text-[#20243A] hover:bg-[#F2F6F9] self-start"
        >
          <CalendarDays className="w-4 h-4 text-[#514B9B]" />
          <span>ดูโปรแกรมทั้งหมด</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {renderFieldBoard(1, 'สาย A', f1)}
        {renderFieldBoard(2, 'สาย B', f2)}
      </div>
    </div>
  );
};
