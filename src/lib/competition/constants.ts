import type { MatchData, MatchStatus, PenaltyOutcome, SeasonData, TeamData } from '../types/competition';

export const SEASON_ID = '2026';

export const EVENT_INFO = {
  projectName: 'HOR 1 FOOTBALL LIVE SCORE',
  appName: 'HOR 1 Football',
  shortName: 'HOR1 LIVE',
  eventName: 'ฟุตบอลประเพณีเชื่อมสัมพันธ์ พี่น้องชาวหอ 1 ม.อ.ปัตตานี ครั้งที่ 10',
  englishName: 'FOOTBALL DORM 1 ALUMNI PSU.PN',
  anniversary: '10th Anniversary',
  eventDateIso: '2026-12-06',
  eventDateThai: '6 ธันวาคม 2569',
  firstKickoffIso: '2026-12-06T08:30:00+07:00',
  location: 'มหาวิทยาลัยสงขลานครินทร์ วิทยาเขตปัตตานี',
  slogan: 'WE ARE ALL BROTHERS',
  timezone: 'Asia/Bangkok',
  activeTeamCount: 11,
  physicalMatchCount: 27,
  byeRecordCount: 1,
  totalResultRecords: 28,
  countedResultsPerTeam: 5,
  maxPointsPerTeam: 15,
} as const;

export const GROUP_A_CODES = [37, 39, 40, 41, 42] as const;
export const GROUP_B_CODES = [43, 44, 45, 46, 47, 48] as const;
export const ALL_ACTIVE_TEAM_CODES = [37, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48] as const;
export const EXCLUDED_TEAM_CODE = 38;

export const OFFICIAL_TEAMS: TeamData[] = [
  { code: 37, name: 'รหัส 37', group: 'A', logoUrl: '/teams/37.jpg', active: true },
  { code: 39, name: 'รหัส 39', group: 'A', logoUrl: '/teams/39.png', active: true },
  { code: 40, name: 'รหัส 40', group: 'A', logoUrl: '/teams/40.jpg', active: true },
  { code: 41, name: 'รหัส 41', group: 'A', logoUrl: '/teams/41.jpg', active: true },
  { code: 42, name: 'รหัส 42', group: 'A', logoUrl: '/teams/42.jpg', active: true },
  { code: 43, name: 'รหัส 43', group: 'B', logoUrl: '/teams/43.jpg', active: true },
  { code: 44, name: 'รหัส 44', group: 'B', logoUrl: '/teams/44.jpg', active: true },
  { code: 45, name: 'รหัส 45', group: 'B', logoUrl: '/teams/45.jpg', active: true },
  { code: 46, name: 'รหัส 46', group: 'B', logoUrl: '/teams/46.jpg', active: true },
  { code: 47, name: 'รหัส 47', group: 'B', logoUrl: '/teams/47.png', active: true },
  { code: 48, name: 'รหัส 48', group: 'B', logoUrl: '/teams/48.jpg', active: true },
];

export const TEAM_MAP: Record<number, TeamData> = Object.fromEntries(
  OFFICIAL_TEAMS.map((t) => [t.code, t])
);

function buildInitialPenalty(home: number | null, away: number | null): {
  penaltyEligibleTeam: number | null;
  penaltyOutcome: PenaltyOutcome;
} {
  if (home === null || away === null) {
    return { penaltyEligibleTeam: null, penaltyOutcome: 'NOT_APPLICABLE' };
  }
  const gap = Math.abs(home - away);
  if (gap >= 4) {
    return {
      penaltyEligibleTeam: Math.min(home, away),
      penaltyOutcome: 'PENDING',
    };
  }
  return { penaltyEligibleTeam: null, penaltyOutcome: 'NOT_APPLICABLE' };
}

function makeFixture(
  id: string,
  matchNumber: number,
  group: 'A' | 'B',
  field: 1 | 2,
  session: 'MORNING' | 'AFTERNOON',
  type: 'REGULAR' | 'EXTRA' | 'BYE',
  timeHHMM: string | null,
  homeTeamCode: number | null,
  awayTeamCode: number | null
): MatchData {
  const scheduledKickoff = timeHHMM ? `2026-12-06T${timeHHMM}:00+07:00` : null;
  const { penaltyEligibleTeam, penaltyOutcome } =
    type === 'BYE'
      ? { penaltyEligibleTeam: null, penaltyOutcome: 'NOT_APPLICABLE' as PenaltyOutcome }
      : buildInitialPenalty(homeTeamCode, awayTeamCode);

  const status: MatchStatus =
    type === 'BYE' || homeTeamCode === null || awayTeamCode === null
      ? 'WAITING_DRAW'
      : 'SCHEDULED';

  return {
    id,
    matchNumber,
    group,
    field,
    session,
    type,
    homeTeamCode,
    awayTeamCode,
    scheduledKickoff,
    actualStartedAt: null,
    finishedAt: null,
    finalizedAt: null,
    status,
    homeNormalGoals: 0,
    awayNormalGoals: 0,
    homeScore: null,
    awayScore: null,
    penaltyEligibleTeam,
    penaltyOutcome,
    penaltyGoal: 0,
    penaltyReason: null,
    correctionReason: null,
    finalized: false,
    version: 1,
  };
}

export const OFFICIAL_FIXTURES: MatchData[] = [
  // Group A — Field 1 (Morning Round-Robin: 10 matches)
  makeFixture('A01', 1, 'A', 1, 'MORNING', 'REGULAR', '08:30', 37, 39),
  makeFixture('A02', 2, 'A', 1, 'MORNING', 'REGULAR', '08:50', 40, 41),
  makeFixture('A03', 3, 'A', 1, 'MORNING', 'REGULAR', '09:10', 42, 37),
  makeFixture('A04', 4, 'A', 1, 'MORNING', 'REGULAR', '09:30', 41, 39),
  makeFixture('A05', 5, 'A', 1, 'MORNING', 'REGULAR', '09:50', 42, 40),
  makeFixture('A06', 6, 'A', 1, 'MORNING', 'REGULAR', '10:10', 37, 41),
  makeFixture('A07', 7, 'A', 1, 'MORNING', 'REGULAR', '10:30', 39, 40),
  makeFixture('A08', 8, 'A', 1, 'MORNING', 'REGULAR', '10:50', 41, 42),
  makeFixture('A09', 9, 'A', 1, 'MORNING', 'REGULAR', '11:10', 40, 37),
  makeFixture('A10', 10, 'A', 1, 'MORNING', 'REGULAR', '11:30', 39, 42),

  // Group A — Field 1 (Afternoon Draw Matches & Bye)
  makeFixture('A11', 11, 'A', 1, 'AFTERNOON', 'EXTRA', '13:30', null, null),
  makeFixture('A12', 12, 'A', 1, 'AFTERNOON', 'EXTRA', '13:50', null, null),
  makeFixture('A-BYE', 13, 'A', 1, 'AFTERNOON', 'BYE', null, null, null),

  // Group B — Field 2 (Full Round-Robin: 15 matches)
  makeFixture('B01', 14, 'B', 2, 'MORNING', 'REGULAR', '08:30', 43, 44),
  makeFixture('B02', 15, 'B', 2, 'MORNING', 'REGULAR', '08:50', 45, 46),
  makeFixture('B03', 16, 'B', 2, 'MORNING', 'REGULAR', '09:10', 47, 48),
  makeFixture('B04', 17, 'B', 2, 'MORNING', 'REGULAR', '09:30', 43, 46),
  makeFixture('B05', 18, 'B', 2, 'MORNING', 'REGULAR', '09:50', 44, 48),
  makeFixture('B06', 19, 'B', 2, 'MORNING', 'REGULAR', '10:10', 45, 47),
  makeFixture('B07', 20, 'B', 2, 'MORNING', 'REGULAR', '10:30', 44, 46),
  makeFixture('B08', 21, 'B', 2, 'MORNING', 'REGULAR', '10:50', 43, 47),
  makeFixture('B09', 22, 'B', 2, 'MORNING', 'REGULAR', '11:10', 45, 48),
  makeFixture('B10', 23, 'B', 2, 'MORNING', 'REGULAR', '11:30', 46, 47),
  makeFixture('B11', 24, 'B', 2, 'AFTERNOON', 'REGULAR', '13:30', 44, 45),
  makeFixture('B12', 25, 'B', 2, 'AFTERNOON', 'REGULAR', '13:50', 43, 48),
  makeFixture('B13', 26, 'B', 2, 'AFTERNOON', 'REGULAR', '14:10', 44, 47),
  makeFixture('B14', 27, 'B', 2, 'AFTERNOON', 'REGULAR', '14:30', 46, 48),
  makeFixture('B15', 28, 'B', 2, 'AFTERNOON', 'REGULAR', '14:50', 43, 45),
];

export const INITIAL_SEASON: SeasonData = {
  seasonId: SEASON_ID,
  eventName: EVENT_INFO.eventName,
  eventDate: EVENT_INFO.eventDateIso,
  timezone: EVENT_INFO.timezone,
  activeTeamCount: EVENT_INFO.activeTeamCount,
  physicalMatchCount: EVENT_INFO.physicalMatchCount,
  tournamentStatus: 'UPCOMING',
  matchDurationMinutes: 20,
  notes: '',
  completedAt: null,
  completedBy: null,
  version: 1,
};

export const MATCH_STATUS_LABELS: Record<MatchStatus, string> = {
  WAITING_DRAW: 'รอจับฉลาก',
  SCHEDULED: 'รอแข่งขัน',
  LIVE: 'กำลังแข่งขัน',
  HALFTIME: 'พักครึ่ง',
  PAUSED: 'หยุดชั่วคราว',
  FINISHED: 'จบการแข่งขัน',
  POSTPONED: 'เลื่อนการแข่งขัน',
  BYE_CONFIRMED: 'ชนะบาย',
};

export const PENALTY_OUTCOME_LABELS: Record<PenaltyOutcome, string> = {
  NOT_APPLICABLE: 'ไม่มีสิทธิ์จุดโทษ',
  PENDING: 'รอผลจุดโทษก่อนเกม',
  SCORED: 'ยิงเข้า (+1 ประตู)',
  MISSED: 'ยิงไม่เข้า (0 ประตู)',
  WAIVED: 'สละสิทธิ์จุดโทษ',
};
