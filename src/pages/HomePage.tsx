import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Radio,
  RefreshCw,
  Trophy,
  Users,
} from 'lucide-react';
import { GeometricHeader } from '../components/branding/GeometricHeader';
import { TeamLogo } from '../components/branding/TeamLogo';
import { MatchCard } from '../components/matches/MatchCard';
import { useCompetition } from '../context/CompetitionContext';
import { EVENT_INFO, TEAM_MAP } from '../lib/competition/constants';
import { formatThaiDateTime, getCountdownToEvent } from '../lib/utils/format';

export const HomePage: React.FC = () => {
  const {
    season,
    matches,
    standings,
    progress,
    completion,
    loading,
    isOnline,
    usingCachedData,
    lastSyncedAt,
    isSeeded,
  } = useCompetition();

  const [countdown, setCountdown] = useState(() =>
    getCountdownToEvent(EVENT_INFO.firstKickoffIso)
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(getCountdownToEvent(EVENT_INFO.firstKickoffIso));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const physicalMatches = matches.filter((m) => m.type !== 'BYE');
  const liveMatches = physicalMatches.filter(
    (m) => m.status === 'LIVE' || m.status === 'HALFTIME' || m.status === 'PAUSED'
  );
  const upcomingMatches = physicalMatches
    .filter((m) => m.status === 'SCHEDULED' || m.status === 'WAITING_DRAW' || m.status === 'POSTPONED')
    .slice(0, 4);
  const latestResults = physicalMatches
    .filter((m) => m.finalized && m.status === 'FINISHED')
    .sort((a, b) => b.matchNumber - a.matchNumber)
    .slice(0, 4);

  const leader = standings.overall[0];
  const hasAnyScore = standings.overall.some((r) => r.played > 0);

  return (
    <div className="space-y-6 sm:space-y-8">
      <GeometricHeader
        rightSlot={
          <Link
            to="/rules"
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4" />
            <span>กติกาการแข่งขัน</span>
          </Link>
        }
      />

      {/* Countdown before tournament kickoff (08:30, 6 Dec 2026) */}
      {!countdown.started && liveMatches.length === 0 && progress.completedPhysicalMatches === 0 && (
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#514B9B]">นับถอยหลังสู่นัดเปิดสนาม</p>
              <h2 className="text-lg sm:text-xl font-bold text-[#20243A] mt-0.5">
                เริ่มแข่งขันคู่แรก 6 ธันวาคม 2569 เวลา 08:30 น.
              </h2>
              <p className="text-sm text-[#64748B] mt-1">
                สนาม 1 (สาย A): รหัส 37 พบ รหัส 39 · สนาม 2 (สาย B): รหัส 43 พบ รหัส 44
              </p>
            </div>
            <div className="grid grid-cols-4 gap-2 sm:gap-3 shrink-0">
              {[
                { label: 'วัน', value: countdown.days },
                { label: 'ชั่วโมง', value: countdown.hours },
                { label: 'นาที', value: countdown.minutes },
                { label: 'วินาที', value: countdown.seconds },
              ].map((item) => (
                <div
                  key={item.label}
                  className="bg-[#F2F6F9] rounded-xl px-3 py-2.5 text-center min-w-[60px]"
                >
                  <div className="font-score text-2xl sm:text-3xl font-extrabold text-[#514B9B] tabular-nums leading-none">
                    {String(item.value).padStart(2, '0')}
                  </div>
                  <div className="text-[11px] text-[#64748B] mt-1">{item.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Tournament Summary Metrics & Connection Freshness */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>ทีมที่เข้าร่วม</span>
            <Users className="w-4 h-4 text-[#514B9B]" />
          </div>
          <div className="font-score text-3xl font-extrabold text-[#20243A] tabular-nums mt-1">
            11 ทีม
          </div>
          <p className="text-xs text-[#64748B] mt-1">สาย A (5) · สาย B (6)</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>แข่งขันจบแล้ว</span>
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
          </div>
          <div className="font-score text-3xl font-extrabold text-[#20243A] tabular-nums mt-1">
            {progress.completedPhysicalMatches} / 27
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            ผลชนะบาย: {progress.byeConfirmed ? 'ยืนยันแล้ว' : 'รอยืนยัน'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>ความคืบหน้าทัวร์นาเมนต์</span>
            <Trophy className="w-4 h-4 text-[#F47B20]" />
          </div>
          <div className="font-score text-3xl font-extrabold text-[#514B9B] tabular-nums mt-1">
            {progress.percentage}%
          </div>
          <div className="w-full h-2 bg-[#F2F6F9] rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-[#514B9B] rounded-full transition-all"
              style={{ width: `${progress.percentage}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-[#64748B]">
            <span>สถานะข้อมูล</span>
            <RefreshCw className="w-4 h-4 text-[#4979B9]" />
          </div>
          <div className="text-sm font-semibold text-[#20243A] mt-1.5">
            {!isOnline || usingCachedData
              ? 'ข้อมูลแคชออฟไลน์'
              : isSeeded
                ? 'เชื่อมต่อเรียลไทม์'
                : 'ตารางแข่งทางการ'}
          </div>
          <p className="text-xs text-[#64748B] mt-1 tabular-nums truncate">
            {lastSyncedAt ? `อัปเดต ${formatThaiDateTime(lastSyncedAt)}` : 'รอซิงค์ข้อมูลสด'}
          </p>
        </div>
      </section>

      {/* Live Matches Section (Only shows LIVE status when matches are genuinely active) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {liveMatches.length > 0 ? (
              <Radio className="w-5 h-5 text-[#DC2626]" />
            ) : (
              <Clock className="w-5 h-5 text-[#514B9B]" />
            )}
            <h2 className="text-lg sm:text-xl font-bold text-[#20243A]">
              {liveMatches.length > 0 ? 'กำลังแข่งขันขณะนี้' : 'สถานะการแข่งขันทั้ง 2 สนาม'}
            </h2>
          </div>
          <Link
            to="/live"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#514B9B] hover:underline whitespace-nowrap"
          >
            <span>ดูหน้าผลสด</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-36 bg-white rounded-2xl border border-[#E2E8F0] animate-pulse" />
            ))}
          </div>
        ) : liveMatches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {liveMatches.map((m) => (
              <MatchCard key={m.id} match={m} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 text-center">
            <p className="text-sm sm:text-base font-medium text-[#20243A]">
              ขณะนี้ยังไม่มีคู่ที่กำลังแข่งขันในสนาม 1 และสนาม 2
            </p>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1">
              เมื่อผู้ดูแลสนามกดเริ่มการแข่งขัน คะแนนสดจะอัปเดตที่หน้านี้อัตโนมัติแบบเรียลไทม์
            </p>
          </div>
        )}
      </section>

      {/* Main 2-Column Dashboard Grid: Schedule/Results + Overall Standings Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Upcoming Matches */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-[#4979B9]" />
                <h2 className="text-lg font-bold text-[#20243A]">โปรแกรมถัดไป</h2>
              </div>
              <Link
                to="/fixtures"
                className="inline-flex items-center gap-1 text-sm font-medium text-[#514B9B] hover:underline whitespace-nowrap"
              >
                <span>โปรแกรมทั้งหมด (27 นัด)</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {upcomingMatches.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {upcomingMatches.map((m) => (
                  <MatchCard key={m.id} match={m} compact />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 text-sm text-[#64748B]">
                ไม่มีแมตช์ที่รอแข่งขันแล้ว
              </div>
            )}
          </section>

          {/* Latest Completed Results */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#20243A]">ผลการแข่งขันล่าสุด</h2>
              <Link
                to="/fixtures"
                className="text-sm font-medium text-[#514B9B] hover:underline whitespace-nowrap"
              >
                ดูผลทั้งหมด
              </Link>
            </div>

            {latestResults.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {latestResults.map((m) => (
                  <MatchCard key={m.id} match={m} compact />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 text-sm text-[#64748B]">
                ยังไม่มีผลการแข่งขันที่ยืนยันแล้ว
              </div>
            )}
          </section>
        </div>

        {/* Overall Ranking Preview */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold text-[#20243A]">ตารางคะแนนรวม (11 ทีม)</h2>
              <p className="text-xs text-[#64748B]">
                {completion.completed && season.tournamentStatus === 'COMPLETED'
                  ? 'ผลการแข่งขันอย่างเป็นทางการ'
                  : hasAnyScore && leader
                    ? `ผู้นำชั่วคราว: ${leader.teamName}`
                    : 'คะแนนเท่ากันเรียงตามรหัสรุ่นน้อยกว่า'}
              </p>
            </div>
            <Link
              to="/standings"
              className="text-sm font-medium text-[#514B9B] hover:underline whitespace-nowrap"
            >
              ดูเต็มตาราง
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs text-[#64748B]">
                  <th className="py-2 pr-2 text-left font-medium">อันดับ</th>
                  <th className="py-2 px-2 text-left font-medium">ทีม</th>
                  <th className="py-2 px-2 text-right font-medium">แข่ง</th>
                  <th className="py-2 px-2 text-right font-medium">ต่าง</th>
                  <th className="py-2 pl-2 text-right font-medium">แต้ม</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {standings.overall.slice(0, 6).map((row, idx) => {
                  const isFirst = idx === 0 && hasAnyScore;
                  return (
                    <tr
                      key={row.teamCode}
                      className={isFirst ? 'bg-[#F9BE13]/15 font-semibold' : ''}
                    >
                      <td className="py-2.5 pr-2 tabular-nums">
                        {row.overallRank}
                        {isFirst && (
                          <span className="ml-1.5 text-[11px] text-[#D97706]">
                            {completion.completed ? 'ชนะเลิศ' : 'ผู้นำ'}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-2">
                        <Link
                          to={`/teams/${row.teamCode}`}
                          className="flex items-center gap-2 hover:text-[#514B9B]"
                        >
                          <TeamLogo code={row.teamCode} size="xs" />
                          <span className="truncate">{TEAM_MAP[row.teamCode]?.name}</span>
                        </Link>
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums">{row.played}</td>
                      <td className="py-2.5 px-2 text-right tabular-nums">
                        {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-bold text-[#514B9B] tabular-nums">
                        {row.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Event Promotional Backdrop Card (Original artwork preserved intact including Team 38) */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F2F6F9]">
            <img
              src="/branding/apptheme-web.jpg"
              alt="โปสเตอร์ประชาสัมพันธ์งานฟุตบอลประเพณีเชื่อมสัมพันธ์ พี่น้องชาวหอ 1 ม.อ.ปัตตานี ครั้งที่ 10"
              referrerPolicy="no-referrer"
              className="w-full h-auto object-contain"
              loading="lazy"
            />
          </div>
          <div className="lg:col-span-5 space-y-3">
            <p className="text-xs font-semibold text-[#F47B20]">
              {EVENT_INFO.anniversary} · {EVENT_INFO.eventDateThai}
            </p>
            <h2 className="text-xl font-bold text-[#20243A] leading-snug">
              {EVENT_INFO.eventName}
            </h2>
            <p className="text-sm text-[#64748B] leading-relaxed">
              ร่วมเชียร์และติดตามผลการแข่งขันฟุตบอลประเพณีพี่น้องชาวหอ 1 ม.อ.ปัตตานี ทั้ง 2 สนาม
              ตลอดวันอาทิตย์ที่ 6 ธันวาคม 2569 ภายใต้สโลแกน{' '}
              <strong className="text-[#514B9B]">{EVENT_INFO.slogan}</strong>
            </p>
            <p className="text-xs text-[#64748B]">
              หมายเหตุ: รุ่นรหัส 38 ยังคงเป็นส่วนหนึ่งของครอบครัวพี่น้องชาวหอ 1 ประจำปี แต่มิได้ส่งทีมเข้าร่วมการแข่งขันในปี 2569 (มีทีมร่วมแข่งขันทั้งหมด 11 ทีม)
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/teams"
                className="inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] rounded-xl bg-[#514B9B] text-white text-sm font-medium hover:bg-[#433e85] transition-colors"
              >
                ดูข้อมูลทั้ง 11 ทีม
              </Link>
              <Link
                to="/rules"
                className="inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] rounded-xl border border-[#E2E8F0] bg-white text-[#20243A] text-sm font-medium hover:bg-[#F2F6F9] transition-colors"
              >
                อ่านกติกาการแข่งขัน
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
