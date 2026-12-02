import React from 'react';
import { Link } from 'react-router-dom';
import { Award, Clock, Trophy } from 'lucide-react';
import { TeamLogo } from '../components/branding/TeamLogo';
import { useCompetition } from '../context/CompetitionContext';

export const ResultsPage: React.FC = () => {
  const { standings, progress, completion, season } = useCompetition();

  const top3 = standings.overall.slice(0, 3);
  const champion = completion.completed ? standings.overall[0] : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#20243A]">
          สรุปผลการแข่งขันประจำปี 2569
        </h1>
        <p className="text-sm text-[#64748B] mt-1">
          ฟุตบอลประเพณีเชื่อมสัมพันธ์ พี่น้องชาวหอ 1 ม.อ.ปัตตานี ครั้งที่ 10
        </p>
      </div>

      {champion ? (
        <>
          {/* Official Champion Showcase */}
          <section className="low-poly-hero text-white rounded-2xl p-6 sm:p-8 text-center space-y-4">
            <div className="inline-flex items-center gap-2 text-sm font-bold text-[#F9BE13] uppercase tracking-wider">
              <Trophy className="w-5 h-5" />
              <span>ชนะเลิศการแข่งขันอย่างเป็นทางการ</span>
            </div>
            <div className="flex flex-col items-center gap-3">
              <TeamLogo code={champion.teamCode} size="xl" />
              <h2 className="text-3xl sm:text-4xl font-bold">{champion.teamName}</h2>
              <p className="text-sm sm:text-base text-white/90 tabular-nums">
                {champion.points} คะแนน · ชนะ {champion.wins} · เสมอ {champion.draws} · แพ้ {champion.losses}
              </p>
            </div>
          </section>

          {/* Top 3 Podium */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {top3.map((row, index) => (
              <Link
                key={row.teamCode}
                to={`/teams/${row.teamCode}`}
                className={`bg-white rounded-2xl border p-5 flex items-center gap-4 ${
                  index === 0 ? 'border-[#F9BE13] bg-[#F9BE13]/10' : 'border-[#E2E8F0]'
                }`}
              >
                <TeamLogo code={row.teamCode} size="lg" />
                <div>
                  <p className="text-xs font-bold text-[#514B9B]">
                    {index === 0 ? 'อันดับ 1 (ชนะเลิศ)' : `อันดับที่ ${index + 1}`}
                  </p>
                  <h3 className="text-lg font-bold text-[#20243A]">{row.teamName}</h3>
                  <p className="text-sm text-[#64748B] tabular-nums">{row.points} คะแนน</p>
                </div>
              </Link>
            ))}
          </section>
        </>
      ) : (
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-[#D97706] font-bold">
            <Clock className="w-5 h-5" />
            <h2>ยังไม่ประกาศทีมชนะเลิศอย่างเป็นทางการ</h2>
          </div>
          <p className="text-sm text-[#64748B] leading-relaxed">
            การประกาศตำแหน่ง <strong>ชนะเลิศ</strong> จะแสดงผลเมื่อการแข่งขันครบทั้ง 27 นัดจริง, ยืนยันผลชนะบายสาย A แล้ว
            และผู้ดูแลระบบกดปิดการแข่งขันอย่างเป็นทางการ (ความคืบหน้าปัจจุบัน: {progress.completedPhysicalMatches}/27 นัด ·{' '}
            ชนะบาย: {progress.byeConfirmed ? 'ยืนยันแล้ว' : 'รอยืนยัน'})
          </p>
          {standings.overall[0]?.played > 0 && (
            <p className="text-sm font-medium text-[#514B9B]">
              ผู้นำชั่วคราวขณะนี้: {standings.overall[0].teamName} ({standings.overall[0].points} คะแนน)
            </p>
          )}
          {season.notes && (
            <div className="pt-2 border-t border-[#E2E8F0] text-sm text-[#20243A]">
              <span className="font-semibold">บันทึกจากผู้จัดงาน:</span> {season.notes}
            </div>
          )}
        </section>
      )}

      {/* Overall 11-Team Ranking Summary */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center gap-2">
          <Award className="w-5 h-5 text-[#514B9B]" />
          <h2 className="text-lg font-bold text-[#20243A]">อันดับรวมทั้งหมด (11 ทีม)</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#F2F6F9] border-b border-[#E2E8F0] text-xs text-[#64748B]">
                <th className="py-3 pl-4 pr-2 text-left">อันดับ</th>
                <th className="py-3 px-2 text-left">ทีม</th>
                <th className="py-3 px-2 text-right">แข่ง</th>
                <th className="py-3 px-2 text-right">ชนะ</th>
                <th className="py-3 px-2 text-right">เสมอ</th>
                <th className="py-3 px-2 text-right">แพ้</th>
                <th className="py-3 px-2 text-right">ต่าง</th>
                <th className="py-3 pl-2 pr-4 text-right">คะแนน</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {standings.overall.map((row) => (
                <tr key={row.teamCode}>
                  <td className="py-3 pl-4 pr-2 font-bold tabular-nums">{row.overallRank}</td>
                  <td className="py-3 px-2">
                    <div className="flex items-center gap-2">
                      <TeamLogo code={row.teamCode} size="xs" />
                      <span className="font-semibold">{row.teamName}</span>
                    </div>
                  </td>
                  <td className="py-3 px-2 text-right tabular-nums">{row.played}</td>
                  <td className="py-3 px-2 text-right tabular-nums">{row.wins}</td>
                  <td className="py-3 px-2 text-right tabular-nums">{row.draws}</td>
                  <td className="py-3 px-2 text-right tabular-nums">{row.losses}</td>
                  <td className="py-3 px-2 text-right tabular-nums">
                    {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                  </td>
                  <td className="py-3 pl-2 pr-4 text-right font-extrabold text-[#514B9B] tabular-nums">
                    {row.points}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
