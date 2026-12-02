import React, { useMemo, useState } from 'react';
import { MatchCard } from '../components/matches/MatchCard';
import { useCompetition } from '../context/CompetitionContext';

type FilterKey =
  | 'ALL'
  | 'GROUP_A'
  | 'GROUP_B'
  | 'FIELD_1'
  | 'FIELD_2'
  | 'UPCOMING'
  | 'LIVE'
  | 'FINISHED'
  | 'MORNING'
  | 'AFTERNOON';

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'ALL', label: 'ทั้งหมด (27 นัด)' },
  { key: 'GROUP_A', label: 'สาย A' },
  { key: 'GROUP_B', label: 'สาย B' },
  { key: 'FIELD_1', label: 'สนาม 1' },
  { key: 'FIELD_2', label: 'สนาม 2' },
  { key: 'MORNING', label: 'รอบเช้า' },
  { key: 'AFTERNOON', label: 'รอบบ่าย' },
  { key: 'UPCOMING', label: 'รอแข่งขัน' },
  { key: 'LIVE', label: 'กำลังแข่ง' },
  { key: 'FINISHED', label: 'จบแล้ว' },
];

export const FixturesPage: React.FC = () => {
  const { matches, loading } = useCompetition();
  const [filter, setFilter] = useState<FilterKey>('ALL');

  const byeRecord = useMemo(
    () => matches.find((m) => m.type === 'BYE' || m.id === 'A-BYE'),
    [matches]
  );

  const filteredPhysical = useMemo(() => {
    const physical = matches.filter((m) => m.type !== 'BYE');
    const sorted = [...physical].sort((a, b) => {
      const ta = a.scheduledKickoff ? new Date(a.scheduledKickoff).getTime() : 0;
      const tb = b.scheduledKickoff ? new Date(b.scheduledKickoff).getTime() : 0;
      if (ta !== tb) return ta - tb;
      if (a.field !== b.field) return a.field - b.field;
      return a.matchNumber - b.matchNumber;
    });

    return sorted.filter((m) => {
      switch (filter) {
        case 'GROUP_A':
          return m.group === 'A';
        case 'GROUP_B':
          return m.group === 'B';
        case 'FIELD_1':
          return m.field === 1;
        case 'FIELD_2':
          return m.field === 2;
        case 'MORNING':
          return m.session === 'MORNING';
        case 'AFTERNOON':
          return m.session === 'AFTERNOON';
        case 'UPCOMING':
          return m.status === 'SCHEDULED' || m.status === 'WAITING_DRAW' || m.status === 'POSTPONED';
        case 'LIVE':
          return m.status === 'LIVE' || m.status === 'HALFTIME' || m.status === 'PAUSED';
        case 'FINISHED':
          return m.finalized && m.status === 'FINISHED';
        default:
          return true;
      }
    });
  }, [matches, filter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#20243A]">โปรแกรมและผลการแข่งขัน</h1>
        <p className="text-sm text-[#64748B]">
          เรียงตามเวลาแข่งขันและหมายเลขสนาม · ทั้งหมด 27 นัดจริง + 1 รายการชนะบายสาย A
        </p>
      </div>

      {/* Filter Segmented Controls */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-white border border-[#E2E8F0] rounded-2xl">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`px-3 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              filter === f.key
                ? 'bg-[#514B9B] text-white'
                : 'text-[#64748B] hover:text-[#20243A] hover:bg-[#F2F6F9]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Separate Group A Bye Card */}
      {byeRecord && (filter === 'ALL' || filter === 'GROUP_A' || filter === 'FIELD_1' || filter === 'AFTERNOON') && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-[#514B9B]">
            รายการชนะบายสาย A (ตำแหน่ง E จากผลจับฉลาก)
          </h2>
          <MatchCard match={byeRecord} />
        </section>
      )}

      {/* Physical Matches List */}
      <section className="space-y-3">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-white rounded-2xl border border-[#E2E8F0] animate-pulse" />
            ))}
          </div>
        ) : filteredPhysical.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredPhysical.map((match) => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-8 text-center text-sm text-[#64748B]">
            ไม่พบโปรแกรมแข่งขันที่ตรงกับตัวกรองที่เลือก
          </div>
        )}
      </section>
    </div>
  );
};
