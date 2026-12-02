import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Info } from 'lucide-react';
import { TeamLogo } from '../components/branding/TeamLogo';
import { useCompetition } from '../context/CompetitionContext';
import { TEAM_MAP } from '../lib/competition/constants';

type StandingsTab = 'overall' | 'groupA' | 'groupB';

export const StandingsPage: React.FC = () => {
  const { standings, completion, season } = useCompetition();
  const [tab, setTab] = useState<StandingsTab>('overall');
  const [showDetailedCols, setShowDetailedCols] = useState(false);

  const rows =
    tab === 'overall'
      ? standings.overall
      : tab === 'groupA'
        ? standings.groupA
        : standings.groupB;

  const hasAnyPoints = rows.some((r) => r.played > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#20243A]">ตารางคะแนนและอันดับ</h1>
          <p className="text-sm text-[#64748B]">
            คำนวณจากผลการแข่งขันที่ยืนยันแล้วและผลชนะบายเท่านั้น
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowDetailedCols((prev) => !prev)}
          className="md:hidden self-start px-3.5 py-2 min-h-[40px] rounded-xl bg-white border border-[#E2E8F0] text-xs font-medium text-[#514B9B]"
        >
          {showDetailedCols ? 'ซ่อนสถิติประตู' : 'แสดงสถิติประตู (ได้/เสีย/ต่าง)'}
        </button>
      </div>

      {/* Tabs */}
      <div className="inline-flex p-1 bg-white border border-[#E2E8F0] rounded-2xl gap-1">
        {[
          { key: 'overall' as const, label: 'อันดับรวม (11 ทีม)' },
          { key: 'groupA' as const, label: 'สาย A (5 ทีม)' },
          { key: 'groupB' as const, label: 'สาย B (6 ทีม)' },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              tab === item.key
                ? 'bg-[#514B9B] text-white'
                : 'text-[#64748B] hover:text-[#20243A]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Official Tiebreaker Note */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 flex items-start gap-3 text-sm text-[#20243A]">
        <Info className="w-5 h-5 text-[#514B9B] shrink-0 mt-0.5" />
        <p>
          <strong>เกณฑ์การจัดอันดับอย่างเป็นทางการ:</strong>{' '}
          คะแนนเท่ากันให้ทีมที่มีรหัสน้อยกว่าได้อันดับสูงกว่า โดยไม่พิจารณาผลต่างประตูได้เสีย
        </p>
      </div>

      {/* Standings Table */}
      <div className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#F2F6F9] border-b border-[#E2E8F0] text-xs text-[#64748B]">
                <th className="py-3 pl-4 pr-2 text-left font-semibold">อันดับ</th>
                <th className="py-3 px-2 text-left font-semibold">ทีม</th>
                {tab === 'overall' && (
                  <th className="hidden sm:table-cell py-3 px-2 text-center font-semibold">สาย</th>
                )}
                <th className="py-3 px-2 text-right font-semibold">แข่ง</th>
                <th className="py-3 px-2 text-right font-semibold">ชนะ</th>
                <th className="py-3 px-2 text-right font-semibold">เสมอ</th>
                <th className="py-3 px-2 text-right font-semibold">แพ้</th>
                <th className={`${showDetailedCols ? 'table-cell' : 'hidden md:table-cell'} py-3 px-2 text-right font-semibold`}>
                  ได้
                </th>
                <th className={`${showDetailedCols ? 'table-cell' : 'hidden md:table-cell'} py-3 px-2 text-right font-semibold`}>
                  เสีย
                </th>
                <th className={`${showDetailedCols ? 'table-cell' : 'hidden md:table-cell'} py-3 px-2 text-right font-semibold`}>
                  ต่าง
                </th>
                <th className="py-3 pl-2 pr-4 text-right font-semibold">แต้ม</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {rows.map((row, idx) => {
                const rank = tab === 'overall' ? row.overallRank : row.groupRank;
                const isLeader = idx === 0 && hasAnyPoints && tab === 'overall';

                return (
                  <tr
                    key={row.teamCode}
                    className={isLeader ? 'bg-[#F9BE13]/20' : 'hover:bg-[#F2F6F9]/50'}
                  >
                    <td className="py-3 pl-4 pr-2 tabular-nums font-bold text-[#20243A]">
                      {rank}
                      {isLeader && (
                        <span className="block text-[11px] font-semibold text-[#D97706]">
                          {completion.completed && season.tournamentStatus === 'COMPLETED'
                            ? 'ชนะเลิศ'
                            : 'ผู้นำชั่วคราว'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-2">
                      <Link
                        to={`/teams/${row.teamCode}`}
                        className="flex items-center gap-2.5 hover:text-[#514B9B]"
                      >
                        <TeamLogo code={row.teamCode} size="xs" />
                        <div className="min-w-0">
                          <span className="font-semibold text-[#20243A] block truncate">
                            {TEAM_MAP[row.teamCode]?.name ?? `รหัส ${row.teamCode}`}
                          </span>
                          {row.hasConfirmedBye && (
                            <span className="text-[11px] text-[#16A34A] font-medium">
                              ชนะบาย (+3 แต้ม)
                            </span>
                          )}
                        </div>
                      </Link>
                    </td>
                    {tab === 'overall' && (
                      <td className="hidden sm:table-cell py-3 px-2 text-center text-xs text-[#64748B]">
                        {row.group}
                      </td>
                    )}
                    <td className="py-3 px-2 text-right tabular-nums">{row.played}</td>
                    <td className="py-3 px-2 text-right tabular-nums">{row.wins}</td>
                    <td className="py-3 px-2 text-right tabular-nums">{row.draws}</td>
                    <td className="py-3 px-2 text-right tabular-nums">{row.losses}</td>
                    <td className={`${showDetailedCols ? 'table-cell' : 'hidden md:table-cell'} py-3 px-2 text-right tabular-nums`}>
                      {row.goalsFor}
                    </td>
                    <td className={`${showDetailedCols ? 'table-cell' : 'hidden md:table-cell'} py-3 px-2 text-right tabular-nums`}>
                      {row.goalsAgainst}
                    </td>
                    <td className={`${showDetailedCols ? 'table-cell' : 'hidden md:table-cell'} py-3 px-2 text-right tabular-nums`}>
                      {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                    </td>
                    <td className="py-3 pl-2 pr-4 text-right font-extrabold text-[#514B9B] tabular-nums text-base">
                      {row.points}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
