import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, PauseCircle, Radio } from 'lucide-react';
import { MATCH_STATUS_LABELS, TEAM_MAP } from '../../lib/competition/constants';
import type { MatchData, MatchStatus } from '../../lib/types/competition';
import { formatKickoffTime, formatThaiDateTime } from '../../lib/utils/format';
import { TeamLogo } from '../branding/TeamLogo';

interface MatchCardProps {
  match: MatchData;
  compact?: boolean;
  adminHref?: string;
}

function getStatusDisplay(status: MatchStatus) {
  switch (status) {
    case 'LIVE':
      return {
        text: MATCH_STATUS_LABELS.LIVE,
        colorClass: 'text-[#DC2626]',
        Icon: Radio,
      };
    case 'HALFTIME':
      return {
        text: MATCH_STATUS_LABELS.HALFTIME,
        colorClass: 'text-[#D97706]',
        Icon: Clock,
      };
    case 'PAUSED':
      return {
        text: MATCH_STATUS_LABELS.PAUSED,
        colorClass: 'text-[#D97706]',
        Icon: PauseCircle,
      };
    case 'FINISHED':
    case 'BYE_CONFIRMED':
      return {
        text: MATCH_STATUS_LABELS[status],
        colorClass: 'text-[#16A34A]',
        Icon: CheckCircle2,
      };
    case 'POSTPONED':
      return {
        text: MATCH_STATUS_LABELS.POSTPONED,
        colorClass: 'text-[#D97706]',
        Icon: AlertCircle,
      };
    default:
      return {
        text: MATCH_STATUS_LABELS[status],
        colorClass: 'text-[#64748B]',
        Icon: Clock,
      };
  }
}

export const MatchCard: React.FC<MatchCardProps> = ({
  match,
  compact = false,
  adminHref,
}) => {
  const statusInfo = getStatusDisplay(match.status);
  const StatusIcon = statusInfo.Icon;

  const isLiveState =
    match.status === 'LIVE' || match.status === 'HALFTIME' || match.status === 'PAUSED';
  const hasScore =
    match.type !== 'BYE' &&
    match.homeScore !== null &&
    match.awayScore !== null &&
    (isLiveState || match.status === 'FINISHED');

  const homeLabel = match.homeTeamCode
    ? TEAM_MAP[match.homeTeamCode]?.name ?? `รหัส ${match.homeTeamCode}`
    : 'รอผลการจับฉลาก';

  const awayLabel =
    match.type === 'BYE'
      ? 'ชนะบาย (+3 คะแนน)'
      : match.awayTeamCode
        ? TEAM_MAP[match.awayTeamCode]?.name ?? `รหัส ${match.awayTeamCode}`
        : 'รอผลการจับฉลาก';

  const targetHref = adminHref || `/matches/${match.id}`;

  return (
    <Link
      to={targetHref}
      className={`block bg-white rounded-2xl border transition-colors hover:border-[#514B9B]/50 focus-visible:outline-2 focus-visible:outline-[#514B9B] ${
        isLiveState ? 'border-[#DC2626]/40 shadow-sm' : 'border-[#E2E8F0]'
      } ${compact ? 'p-3.5' : 'p-4 sm:p-5'}`}
    >
      {/* Top unboxed metadata row */}
      <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] mb-3">
        <div className="flex items-center gap-1.5 min-w-0 truncate">
          <span className="font-semibold text-[#514B9B]">{match.id}</span>
          <span aria-hidden="true">·</span>
          <span>สนาม {match.field}</span>
          <span aria-hidden="true">·</span>
          <span>สาย {match.group}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {match.type === 'BYE' ? 'รอบบ่าย' : `${formatKickoffTime(match.scheduledKickoff)} น.`}
          </span>
        </div>

        <span
          className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap shrink-0 ${statusInfo.colorClass}`}
        >
          <StatusIcon className="w-3.5 h-3.5" />
          <span>{statusInfo.text}</span>
        </span>
      </div>

      {/* Main scoreboard row */}
      {match.type === 'BYE' ? (
        <div className="flex items-center justify-between gap-3 py-1">
          <div className="flex items-center gap-3 min-w-0">
            <TeamLogo code={match.homeTeamCode} size={compact ? 'sm' : 'md'} />
            <div className="min-w-0">
              <p className="font-heading font-semibold text-base text-[#20243A] truncate">
                {homeLabel}
              </p>
              <p className="text-xs text-[#64748B]">ได้สิทธิ์ชนะบาย สาย A</p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="font-score text-xl font-bold text-[#16A34A] tabular-nums">
              {match.finalized ? '+3 คะแนน' : 'รอจับฉลาก/ยืนยัน'}
            </span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
          {/* Home Team */}
          <div className="flex items-center justify-end gap-2 sm:gap-3 min-w-0 text-right">
            <span className="font-heading font-semibold text-sm sm:text-base text-[#20243A] truncate">
              {homeLabel}
            </span>
            <TeamLogo code={match.homeTeamCode} size={compact ? 'sm' : 'md'} />
          </div>

          {/* Center Score */}
          <div className="px-2 sm:px-3 text-center shrink-0">
            {hasScore ? (
              <div className="font-score text-2xl sm:text-3xl font-extrabold tracking-tight text-[#20243A] tabular-nums leading-none">
                <span>{match.homeScore}</span>
                <span className="mx-1.5 text-[#64748B]">-</span>
                <span>{match.awayScore}</span>
              </div>
            ) : (
              <span className="font-score text-lg sm:text-xl font-bold text-[#64748B]">
                VS
              </span>
            )}
          </div>

          {/* Away Team */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 text-left">
            <TeamLogo code={match.awayTeamCode} size={compact ? 'sm' : 'md'} />
            <span className="font-heading font-semibold text-sm sm:text-base text-[#20243A] truncate">
              {awayLabel}
            </span>
          </div>
        </div>
      )}

      {/* Pre-match special penalty indicator & timestamp */}
      {(match.penaltyEligibleTeam !== null || match.updatedAt) && (
        <div className="mt-3 pt-2.5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
          {match.penaltyEligibleTeam !== null ? (
            <span className="text-[#D97706] font-medium">
              สิทธิ์จุดโทษก่อนเกม: รหัส {match.penaltyEligibleTeam}
              {match.penaltyOutcome === 'SCORED' && ' (ยิงเข้า +1)'}
              {match.penaltyOutcome === 'MISSED' && ' (ยิงไม่เข้า)'}
              {match.penaltyOutcome === 'WAIVED' && ' (สละสิทธิ์)'}
            </span>
          ) : (
            <span />
          )}
          {match.updatedAt && (
            <span className="tabular-nums">อัปเดต {formatThaiDateTime(match.updatedAt)}</span>
          )}
        </div>
      )}
    </Link>
  );
};
