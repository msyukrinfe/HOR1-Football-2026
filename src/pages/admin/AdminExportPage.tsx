import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Download, FileJson, FileSpreadsheet } from 'lucide-react';
import { useCompetition } from '../../context/CompetitionContext';
import {
  exportFixturesCsv,
  exportStandingsCsv,
  exportTournamentJson,
} from '../../lib/utils/export';

export const AdminExportPage: React.FC = () => {
  const { season, draw, matches, standings, progress } = useCompetition();

  const actions = [
    {
      title: 'โปรแกรมและผลการแข่งขันทั้งหมด (CSV)',
      description: 'ครบทั้ง 27 นัดจริง + 1 รายการชนะบาย รองรับภาษาไทยใน Excel (UTF-8 BOM)',
      icon: FileSpreadsheet,
      onClick: () => exportFixturesCsv(matches),
    },
    {
      title: 'ตารางคะแนนรวม 11 ทีม (CSV)',
      description: 'อันดับรวม คะแนน ประตูได้/เสีย และสถานะชนะบาย',
      icon: FileSpreadsheet,
      onClick: () => exportStandingsCsv(standings.overall, 'overall', 'hor1-2026-standings-overall.csv'),
    },
    {
      title: 'ตารางคะแนนสาย A — 5 ทีม (CSV)',
      description: 'เฉพาะทีมสาย A (37, 39, 40, 41, 42)',
      icon: FileSpreadsheet,
      onClick: () => exportStandingsCsv(standings.groupA, 'groupA', 'hor1-2026-standings-group-a.csv'),
    },
    {
      title: 'ตารางคะแนนสาย B — 6 ทีม (CSV)',
      description: 'เฉพาะทีมสาย B (43, 44, 45, 46, 47, 48)',
      icon: FileSpreadsheet,
      onClick: () => exportStandingsCsv(standings.groupB, 'groupB', 'hor1-2026-standings-group-b.csv'),
    },
    {
      title: 'สำรองข้อมูลทัวร์นาเมนต์ทั้งหมด (JSON)',
      description: 'รวม Season, Draw, Matches และ Standings ทั้งชุด',
      icon: FileJson,
      onClick: () => exportTournamentJson({ season, draw, matches, standings }),
    },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <Link
          to="/admin"
          className="w-11 h-11 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[#20243A]"
          aria-label="กลับแผงควบคุม"
        >
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#20243A]">สรุปและส่งออกผลการแข่งขัน</h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            จบแล้ว {progress.completedPhysicalMatches}/27 นัด · ชนะบาย: {progress.byeConfirmed ? 'ยืนยันแล้ว' : 'รอยืนยัน'}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {actions.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.title}
              type="button"
              onClick={item.onClick}
              className="w-full text-left bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-[#514B9B]/60 transition-colors"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#F2F6F9] flex items-center justify-center text-[#514B9B] shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-semibold text-sm sm:text-base text-[#20243A]">{item.title}</h2>
                  <p className="text-xs text-[#64748B] mt-0.5">{item.description}</p>
                </div>
              </div>
              <Download className="w-5 h-5 text-[#514B9B] shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
};
