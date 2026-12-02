import React from 'react';
import { Link } from 'react-router-dom';
import { TeamLogo } from '../components/branding/TeamLogo';
import { useCompetition } from '../context/CompetitionContext';

export const TeamsPage: React.FC = () => {
  const { teams, standings } = useCompetition();

  const groupA = teams.filter((t) => t.group === 'A' && t.active);
  const groupB = teams.filter((t) => t.group === 'B' && t.active);

  const renderGroup = (title: string, subtitle: string, list: typeof teams) => (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-bold text-[#20243A]">{title}</h2>
        <p className="text-xs text-[#64748B]">{subtitle}</p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
        {list.map((team) => {
          const stat = standings.overall.find((s) => s.teamCode === team.code);
          return (
            <Link
              key={team.code}
              to={`/teams/${team.code}`}
              className="bg-white rounded-2xl border border-[#E2E8F0] p-4 flex flex-col items-center text-center hover:border-[#514B9B]/60 transition-colors"
            >
              <TeamLogo code={team.code} size="lg" />
              <h3 className="font-heading font-bold text-base text-[#20243A] mt-3">
                {team.name}
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
                สาย {team.group} · อันดับรวม {stat?.overallRank ?? '-'}
              </p>
              <p className="text-xs font-semibold text-[#514B9B] mt-1 tabular-nums">
                {stat?.points ?? 0} คะแนน
              </p>
            </Link>
          );
        })}
      </div>
    </section>
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#20243A]">ทีมที่เข้าร่วมการแข่งขัน (11 ทีม)</h1>
        <p className="text-sm text-[#64748B]">
          แบ่งเป็นสาย A (สนาม 1) จำนวน 5 ทีม และสาย B (สนาม 2) จำนวน 6 ทีม · รุ่นรหัส 38 มิได้ส่งทีมลงแข่งในฤดูกาล 2569
        </p>
      </div>

      {renderGroup('สาย A — สนาม 1 (5 ทีม)', 'พบกันหมดรอบเช้า 4 นัด + รอบบ่ายตามผลจับฉลาก', groupA)}
      {renderGroup('สาย B — สนาม 2 (6 ทีม)', 'พบกันหมดครบ 5 นัดตลอดวัน', groupB)}
    </div>
  );
};
