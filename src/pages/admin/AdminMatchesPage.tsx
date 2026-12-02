import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { MatchCard } from '../../components/matches/MatchCard';
import { useCompetition } from '../../context/CompetitionContext';

export const AdminMatchesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const fieldParam = searchParams.get('field');
  const { matches } = useCompetition();

  const physicalMatches = matches
    .filter((m) => m.type !== 'BYE')
    .filter((m) => {
      if (fieldParam === '1') return m.field === 1;
      if (fieldParam === '2') return m.field === 2;
      return true;
    })
    .sort((a, b) => a.matchNumber - b.matchNumber);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/admin"
            className="w-11 h-11 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-[#20243A]"
            aria-label="กลับแผงควบคุม"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#20243A]">จัดการแมตช์การแข่งขัน</h1>
            <p className="text-xs sm:text-sm text-[#64748B]">แตะเลือกแมตช์ที่ต้องการรายงานผลสดหรือแก้ไขคะแนน</p>
          </div>
        </div>
      </div>

      {/* Field Filter Buttons */}
      <div className="inline-flex p-1 bg-white border border-[#E2E8F0] rounded-2xl gap-1">
        {[
          { key: '', label: 'ทั้งหมด (27 นัด)' },
          { key: '1', label: 'สนาม 1 · สาย A (12 นัด)' },
          { key: '2', label: 'สนาม 2 · สาย B (15 นัด)' },
        ].map((item) => {
          const active = (fieldParam || '') === item.key;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => setSearchParams(item.key ? { field: item.key } : {})}
              className={`px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                active ? 'bg-[#514B9B] text-white' : 'text-[#64748B] hover:text-[#20243A]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {physicalMatches.map((match) => (
          <MatchCard key={match.id} match={match} adminHref={`/admin/matches/${match.id}`} />
        ))}
      </div>
    </div>
  );
};
