export type GroupCode = 'A' | 'B';
export type FieldNumber = 1 | 2;
export type MatchSession = 'MORNING' | 'AFTERNOON';
export type MatchType = 'REGULAR' | 'EXTRA' | 'BYE';

export type MatchStatus =
  | 'WAITING_DRAW'
  | 'SCHEDULED'
  | 'LIVE'
  | 'HALFTIME'
  | 'PAUSED'
  | 'FINISHED'
  | 'POSTPONED'
  | 'BYE_CONFIRMED';

export type PenaltyOutcome =
  | 'NOT_APPLICABLE'
  | 'PENDING'
  | 'SCORED'
  | 'MISSED'
  | 'WAIVED';

export type TournamentStatus = 'UPCOMING' | 'IN_PROGRESS' | 'COMPLETED';

export interface TeamData {
  code: number;
  name: string;
  group: GroupCode;
  logoUrl: string;
  active: boolean;
  updatedAt?: string;
  updatedBy?: string;
}

export interface MatchData {
  id: string;
  matchNumber: number;
  group: GroupCode;
  field: FieldNumber;
  session: MatchSession;
  type: MatchType;
  homeTeamCode: number | null;
  awayTeamCode: number | null;
  scheduledKickoff: string | null; // e.g. "2026-12-06T08:30:00+07:00"
  actualStartedAt?: string | null;
  finishedAt?: string | null;
  finalizedAt?: string | null;
  status: MatchStatus;
  homeNormalGoals: number;
  awayNormalGoals: number;
  homeScore: number | null;
  awayScore: number | null;
  penaltyEligibleTeam: number | null;
  penaltyOutcome: PenaltyOutcome;
  penaltyGoal: number;
  penaltyReason?: string | null;
  correctionReason?: string | null;
  finalized: boolean;
  version: number;
  updatedAt?: string;
  updatedBy?: string;
}

export interface GroupADrawData {
  positionA: number | null;
  positionB: number | null;
  positionC: number | null;
  positionD: number | null;
  positionE: number | null;
  status: 'PENDING' | 'CONFIRMED';
  byeConfirmed: boolean;
  confirmedAt?: string | null;
  confirmedBy?: string | null;
  updatedAt?: string;
  updatedBy?: string;
  version: number;
}

export interface SeasonData {
  seasonId: string;
  eventName: string;
  eventDate: string;
  timezone: string;
  activeTeamCount: number;
  physicalMatchCount: number;
  tournamentStatus: TournamentStatus;
  matchDurationMinutes?: number;
  notes?: string;
  completedAt?: string | null;
  completedBy?: string | null;
  updatedAt?: string;
  updatedBy?: string;
  version: number;
}

export interface StandingRow {
  teamCode: number;
  teamName: string;
  logoUrl: string;
  group: GroupCode;
  played: number;
  actualMatchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  byeWins: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
  groupRank: number;
  overallRank: number;
  hasConfirmedBye: boolean;
}

export interface CompetitionProgress {
  totalPhysicalMatches: number;
  completedPhysicalMatches: number;
  liveMatchesCount: number;
  byeConfirmed: boolean;
  totalResultRecords: number;
  completedResultRecords: number;
  percentage: number;
}

export interface PublicOverviewSummary {
  kind: 'overview';
  tournamentStatus: TournamentStatus;
  progress: CompetitionProgress;
  liveMatchIds: string[];
  latestFinishedIds: string[];
  leaderTeamCode: number | null;
  championTeamCode: number | null;
  updatedAt?: string;
  updatedBy?: string;
  version: number;
}

export interface PublicFieldSummary {
  kind: 'field1' | 'field2';
  field: FieldNumber;
  currentMatchId: string | null;
  nextMatchId: string | null;
  updatedAt?: string;
  updatedBy?: string;
  version: number;
}

export interface PublicStandingsSummary {
  kind: 'standings';
  overall: StandingRow[];
  groupA: StandingRow[];
  groupB: StandingRow[];
  updatedAt?: string;
  updatedBy?: string;
  version: number;
}
