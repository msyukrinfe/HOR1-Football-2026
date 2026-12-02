import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { TeamLogo } from '../components/branding/TeamLogo';
import { MatchCard } from '../components/matches/MatchCard';
import { useCompetition } from '../context/CompetitionContext';
import { EXCLUDED_TEAM_CODE } from '../lib/competition/constants';

export const TeamDetailPage: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  const teamCode = Number(code);
  const { teams, matches, standings } = useCompetition();

  const team = teams.find((t) => t.code === teamCode);
  const stat = standings.overall.find((s) => s.teamCode === teamCode);

  if (!team || teamCode === EXCLUDED_TEAM_CODE) {
    return (
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-8 text-center space-y-3">
        <p className="text-lg font-bold text-[#20243A]">
          {teamCode === EXCLUDED_TEAM_CODE
            ? 'รุ่นรหัส 38 ไม่ได้เข้าร่วมการแข่งขันประจำปี 2569'
            : `ไม่พบข้อมูลทีมรหัส ${code}`}
        </p>
        <Link to="/teams" className="inline-block text-sm font-medium text-[#514B9B] hover:underline">
          กลับไปหน้าข้อมูลทีม
        </Link>
      </div>
    );
  }

  const teamMatches = matches
    .filter((m) => m.homeTeamCode === teamCode || m.awayTeamCode === teamCode)
    .sort((a, b) => a.matchNumber - b.matchNumber);

  const upcoming = teamMatches.filter((m) => !m.finalized);
  const completed = teamMatches.filter((m) => m.finalized);

  return (
    <div className="space-y-6">
      <Link
        to="/teams"
        className="inline-flex items-center gap-2 text-sm font-medium text-[#514B9B] hover:underline min-h-[44px]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>กลับไปหน้าข้อมูลทีม</span>
      </Link>

      {/* Team Summary Header */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6 flex flex-col sm:flex-row items-center sm:items-start justify-between gap-5">
        <div className="flex items-center gap-4">
          <TeamLogo code={team.code} size="xl" />
          <div>
            <p className="text-xs font-semibold text-[#514B9B]">สาย {team.group}</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#20243A]">{team.name}</h1>
            <p className="text-sm text-[#64748B] mt-1 tabular-nums">
              อันดับรวม #{stat?.overallRank ?? '-'} · อันดับในสาย #{stat?.groupRank ?? '-'}
            </p>
            {stat?.hasConfirmedBye && (
              <p className="text-xs font-semibold text-[#16A34A] mt-1">
                ได้รับสิทธิ์ชนะบายสาย A (+3 คะแนน)
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-3 w-full sm:w-auto text-center">
          <div className="bg-[#F2F6F9] rounded-xl px-3 py-2.5">
            <div className="font-score text-2xl font-extrabold text-[#514B9B] tabular-nums">
              {stat?.points ?? 0}
            </div>
            <div className="text-[11px] text-[#64748B]">คะแนน</div>
          </div>
          <div className="bg-[#F2F6F9] rounded-xl px-3 py-2.5">
            <div className="font-score text-2xl font-extrabold text-[#16A34A] tabular-nums">
              {stat?.wins ?? 0}
            </div>
            <div className="text-[11px] text-[#64748B]">ชนะ</div>
          </div>
          <div className="bg-[#F2F6F9] rounded-xl px-3 py-2.5">
            <div className="font-score text-2xl font-extrabold text-[#D97706] tabular-nums">
              {stat?.draws ?? 0}
            </div>
            <div className="text-[11px] text-[#64748B]">เสมอ</div>
          </div>
          <div className="bg-[#F2F6F9] rounded-xl px-3 py-2.5">
            <div className="font-score text-2xl font-extrabold text-[#64748B] tabular-nums">
              {stat?.losses ?? 0}
            </div>
            <div className="text-[11px] text-[#64748B]">แพ้</div>
          </div>
        </div>
      </section>

      {/* Upcoming / Remaining Fixtures */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#20243A]">โปรแกรมที่รอแข่งขัน</h2>
        {upcoming.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upcoming.map((m) => (
              <MatchCard key={m.id} match={m} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 text-sm text-[#64748B]">
            ไม่มีโปรแกรมที่รอแข่งขัน
          </div>
        )}
      </section>

      {/* Completed Matches */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#20243A]">ประวัติผลการแข่งขัน</h2>
        {completed.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {completed.map((m) => (
              <MatchCard key={m.id} match={m} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 text-sm text-[#64748B]">
            ยังไม่มีผลการแข่งขันที่ยืนยันแล้ว
          </div>
        )}
      </section>
    </div>
  );
};
