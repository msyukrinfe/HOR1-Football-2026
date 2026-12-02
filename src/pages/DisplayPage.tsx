import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Maximize2, Minimize2, Wifi, WifiOff } from 'lucide-react';
import { TeamLogo } from '../components/branding/TeamLogo';
import { useCompetition } from '../context/CompetitionContext';
import { EVENT_INFO, MATCH_STATUS_LABELS, TEAM_MAP } from '../lib/competition/constants';
import { formatBangkokClock, formatKickoffTime } from '../lib/utils/format';

export const DisplayPage: React.FC = () => {
  const { matches, standings, isOnline, completion } = useCompetition();
  const [clock, setClock] = useState(() => formatBangkokClock());
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setClock(formatBangkokClock()), 1000);
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      clearInterval(timer);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      await document.exitFullscreen?.().catch(() => {});
    }
  };

  const physicalMatches = matches
    .filter((m) => m.type !== 'BYE')
    .sort((a, b) => a.matchNumber - b.matchNumber);

  const getFieldView = (field: 1 | 2) => {
    const list = physicalMatches.filter((m) => m.field === field);
    const current =
      list.find((m) => m.status === 'LIVE' || m.status === 'HALFTIME' || m.status === 'PAUSED') ||
      list.find((m) => m.status === 'SCHEDULED') ||
      list[list.length - 1];
    const upcoming = list.filter((m) => m.status === 'SCHEDULED' && m.id !== current?.id).slice(0, 2);
    return { current, upcoming };
  };

  const f1 = getFieldView(1);
  const f2 = getFieldView(2);

  return (
    <div className="min-h-screen bg-[#20243A] text-white p-4 sm:p-6 flex flex-col gap-5">
      {/* Top TV Broadcast Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 bg-[#514B9B] rounded-2xl px-5 py-3.5 border border-white/10">
        <div className="flex items-center gap-3.5">
          <img
            src="/icons/icon-192.png"
            alt="HOR 1 Football"
            className="w-11 h-11 rounded-full bg-white p-0.5 object-cover"
          />
          <div>
            <h1 className="font-heading text-lg sm:text-xl font-bold leading-tight">
              {EVENT_INFO.eventName}
            </h1>
            <p className="text-xs text-[#F9BE13] font-score tracking-wider uppercase font-bold">
              {EVENT_INFO.englishName} · {EVENT_INFO.slogan}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="font-score text-2xl sm:text-3xl font-bold tabular-nums leading-none">
              {clock}
            </div>
            <div className="flex items-center justify-end gap-1.5 text-xs text-white/80 mt-1">
              {isOnline ? <Wifi className="w-3.5 h-3.5 text-[#16A34A]" /> : <WifiOff className="w-3.5 h-3.5 text-[#F47B20]" />}
              <span>{isOnline ? 'เชื่อมต่อสด' : 'ออฟไลน์'}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-2.5 min-h-[44px] min-w-[44px] rounded-xl bg-white/15 hover:bg-white/25 transition-colors flex items-center justify-center"
            aria-label={isFullscreen ? 'ออกจากเต็มหน้าจอ' : 'ขยายเต็มหน้าจอ'}
          >
            {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </button>

          {!isFullscreen && (
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>หน้าหลัก</span>
            </Link>
          )}
        </div>
      </header>

      {/* Main TV Grid */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left: Both Fields Large Scoreboards */}
        <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-5">
          {[
            { field: 1, label: 'สนาม 1 · สาย A', data: f1 },
            { field: 2, label: 'สนาม 2 · สาย B', data: f2 },
          ].map(({ field, label, data }) => {
            const m = data.current;
            return (
              <section
                key={field}
                className="bg-white/5 border border-white/15 rounded-2xl p-5 sm:p-6 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between text-sm mb-4">
                  <span className="font-heading font-bold text-[#F9BE13]">{label}</span>
                  {m && (
                    <span
                      className={`font-semibold ${
                        m.status === 'LIVE' ? 'text-[#F47B20]' : 'text-white/80'
                      }`}
                    >
                      {m.id} · {MATCH_STATUS_LABELS[m.status]} · {formatKickoffTime(m.scheduledKickoff)} น.
                    </span>
                  )}
                </div>

                {m ? (
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 my-2">
                    <div className="flex flex-col items-center text-center gap-2">
                      <TeamLogo code={m.homeTeamCode} size="xl" />
                      <span className="font-heading text-xl font-bold">
                        {m.homeTeamCode ? TEAM_MAP[m.homeTeamCode]?.name : 'รอจับฉลาก'}
                      </span>
                    </div>

                    <div className="font-score text-6xl sm:text-7xl font-extrabold tabular-nums text-center px-3">
                      {m.homeScore ?? 0} - {m.awayScore ?? 0}
                    </div>

                    <div className="flex flex-col items-center text-center gap-2">
                      <TeamLogo code={m.awayTeamCode} size="xl" />
                      <span className="font-heading text-xl font-bold">
                        {m.awayTeamCode ? TEAM_MAP[m.awayTeamCode]?.name : 'รอจับฉลาก'}
                      </span>
                    </div>
                  </div>
                ) : null}

                {data.upcoming.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-white/10 text-xs text-white/75 flex flex-wrap gap-x-5 gap-y-1">
                    <span className="font-semibold text-white">คู่ถัดไป:</span>
                    {data.upcoming.map((u) => (
                      <span key={u.id} className="tabular-nums">
                        {u.id} ({formatKickoffTime(u.scheduledKickoff)} น.) รหัส {u.homeTeamCode ?? '?'} vs {u.awayTeamCode ?? '?'}
                      </span>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* Right: Overall 11-Team Standings */}
        <section className="xl:col-span-5 bg-white/5 border border-white/15 rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading text-lg font-bold text-[#F9BE13]">
              ตารางคะแนนรวม (11 ทีม)
            </h2>
            <span className="text-xs text-white/70">
              {completion.completed ? 'ผลทางการ' : 'คะแนนเท่ากันเรียงรหัสน้อยกว่า'}
            </span>
          </div>

          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/15 text-xs text-white/70">
                  <th className="py-2 text-left">#</th>
                  <th className="py-2 text-left">ทีม</th>
                  <th className="py-2 text-right">แข่ง</th>
                  <th className="py-2 text-right">ชนะ</th>
                  <th className="py-2 text-right">ต่าง</th>
                  <th className="py-2 text-right">แต้ม</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {standings.overall.map((row, idx) => (
                  <tr
                    key={row.teamCode}
                    className={idx === 0 && row.played > 0 ? 'bg-[#F9BE13]/20 font-bold' : ''}
                  >
                    <td className="py-2 tabular-nums">{row.overallRank}</td>
                    <td className="py-2">
                      <div className="flex items-center gap-2">
                        <TeamLogo code={row.teamCode} size="xs" />
                        <span>{row.teamName}</span>
                      </div>
                    </td>
                    <td className="py-2 text-right tabular-nums">{row.played}</td>
                    <td className="py-2 text-right tabular-nums">{row.wins}</td>
                    <td className="py-2 text-right tabular-nums">
                      {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                    </td>
                    <td className="py-2 text-right font-score text-xl font-bold text-[#F9BE13] tabular-nums">
                      {row.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
