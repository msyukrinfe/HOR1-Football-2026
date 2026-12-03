import type {
  CompetitionProgress,
  GroupADrawData,
  MatchData,
  MatchStatus,
  PenaltyOutcome,
  SeasonData,
  StandingRow,
  TeamData,
} from '../types/competition';
import {
  EXCLUDED_TEAM_CODE,
  GROUP_A_CODES,
  INITIAL_SEASON,
  OFFICIAL_FIXTURES,
  OFFICIAL_TEAMS,
} from './constants';

export interface PenaltyEligibilityResult {
  yearGap: number;
  eligibleTeam: number | null;
  penaltyAttempts: 0 | 1;
}

export function calculatePenaltyEligibility(
  homeCode: number | null,
  awayCode: number | null
): PenaltyEligibilityResult {
  if (homeCode === null || awayCode === null) {
    return { yearGap: 0, eligibleTeam: null, penaltyAttempts: 0 };
  }
  const yearGap = Math.abs(homeCode - awayCode);
  const eligibleTeam = yearGap >= 4 ? Math.min(homeCode, awayCode) : null;
  const penaltyAttempts = yearGap >= 4 ? 1 : 0;
  return { yearGap, eligibleTeam, penaltyAttempts };
}

export function calculateMatchScore(params: {
  homeNormalGoals: number;
  awayNormalGoals: number;
  homeCode: number | null;
  awayCode: number | null;
  penaltyEligibleTeam: number | null;
  penaltyOutcome: PenaltyOutcome;
}): {
  homeScore: number;
  awayScore: number;
  penaltyGoal: 0 | 1;
} {
  const safeHomeNormal = Math.max(0, Math.floor(params.homeNormalGoals));
  const safeAwayNormal = Math.max(0, Math.floor(params.awayNormalGoals));

  const penaltyGoal: 0 | 1 =
    params.penaltyEligibleTeam !== null && params.penaltyOutcome === 'SCORED' ? 1 : 0;

  const homePenaltyBonus =
    penaltyGoal === 1 && params.homeCode !== null && params.penaltyEligibleTeam === params.homeCode
      ? 1
      : 0;
  const awayPenaltyBonus =
    penaltyGoal === 1 && params.awayCode !== null && params.penaltyEligibleTeam === params.awayCode
      ? 1
      : 0;

  return {
    homeScore: safeHomeNormal + homePenaltyBonus,
    awayScore: safeAwayNormal + awayPenaltyBonus,
    penaltyGoal,
  };
}

export interface DrawValidationResult {
  valid: boolean;
  error?: string;
}

export function validateGroupADraw(input: {
  positionA: number | null;
  positionB: number | null;
  positionC: number | null;
  positionD: number | null;
  positionE: number | null;
}): DrawValidationResult {
  const positions = [
    input.positionA,
    input.positionB,
    input.positionC,
    input.positionD,
    input.positionE,
  ];

  if (positions.some((p) => p === null || p === undefined)) {
    return { valid: false, error: 'กรุณาระบุทีมให้ครบทั้ง 5 ตำแหน่ง (A, B, C, D, E)' };
  }

  const numericPositions = positions as number[];

  if (numericPositions.includes(EXCLUDED_TEAM_CODE)) {
    return { valid: false, error: 'ทีมรหัส 38 ไม่ได้เข้าร่วมการแข่งขันประจำปี 2569' };
  }

  const allowedSet = new Set<number>(GROUP_A_CODES);
  if (numericPositions.some((code) => !allowedSet.has(code))) {
    return { valid: false, error: 'สามารถเลือกได้เฉพาะทีมในสาย A (รหัส 37, 39, 40, 41, 42) เท่านั้น' };
  }

  const uniqueSet = new Set<number>(numericPositions);
  if (uniqueSet.size !== 5) {
    return { valid: false, error: 'ห้ามเลือกทีมซ้ำกันในตำแหน่งจับฉลาก' };
  }

  return { valid: true };
}

export function canModifyGroupADraw(matches: MatchData[]): { allowed: boolean; reason?: string } {
  const affectedIds = new Set(['A11', 'A12', 'A-BYE']);
  const affected = matches.filter((m) => affectedIds.has(m.id));
  const blocked = affected.find(
    (m) =>
      m.finalized ||
      m.status === 'LIVE' ||
      m.status === 'HALFTIME' ||
      m.status === 'PAUSED' ||
      m.status === 'FINISHED' ||
      m.status === 'BYE_CONFIRMED'
  );
  if (blocked) {
    return {
      allowed: false,
      reason: `ไม่สามารถแก้ไขผลจับฉลากได้ เนื่องจากรายการ ${blocked.id} เริ่มแข่งขันหรือยืนยันผลแล้ว`,
    };
  }
  return { allowed: true };
}

export function applyGroupADrawToMatches(
  matches: MatchData[],
  draw: Pick<GroupADrawData, 'positionA' | 'positionB' | 'positionC' | 'positionD' | 'positionE'>
): MatchData[] {
  const validation = validateGroupADraw(draw);
  if (!validation.valid) {
    throw new Error(validation.error || 'ข้อมูลจับฉลากสาย A ไม่ถูกต้อง');
  }

  const posA = draw.positionA!;
  const posB = draw.positionB!;
  const posC = draw.positionC!;
  const posD = draw.positionD!;
  const posE = draw.positionE!;

  return matches.map((match) => {
    if (match.id === 'A11') {
      const eligibility = calculatePenaltyEligibility(posA, posC);
      return {
        ...match,
        homeTeamCode: posA,
        awayTeamCode: posC,
        status: 'SCHEDULED',
        penaltyEligibleTeam: eligibility.eligibleTeam,
        penaltyOutcome: eligibility.eligibleTeam !== null ? 'PENDING' : 'NOT_APPLICABLE',
        penaltyGoal: 0,
      };
    }
    if (match.id === 'A12') {
      const eligibility = calculatePenaltyEligibility(posB, posD);
      return {
        ...match,
        homeTeamCode: posB,
        awayTeamCode: posD,
        status: 'SCHEDULED',
        penaltyEligibleTeam: eligibility.eligibleTeam,
        penaltyOutcome: eligibility.eligibleTeam !== null ? 'PENDING' : 'NOT_APPLICABLE',
        penaltyGoal: 0,
      };
    }
    if (match.id === 'A-BYE') {
      return {
        ...match,
        homeTeamCode: posE,
        awayTeamCode: null,
        status: match.finalized ? 'BYE_CONFIRMED' : 'SCHEDULED',
        penaltyEligibleTeam: null,
        penaltyOutcome: 'NOT_APPLICABLE',
        penaltyGoal: 0,
      };
    }
    return match;
  });
}

export function sortStandings<T extends { points: number; teamCode: number }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => b.points - a.points || Number(a.teamCode) - Number(b.teamCode));
}

export function calculateStandings(
  teams: TeamData[],
  matches: MatchData[],
  draw?: GroupADrawData | null
): {
  overall: StandingRow[];
  groupA: StandingRow[];
  groupB: StandingRow[];
} {
  const activeTeams = teams.filter((t) => t.active && t.code !== EXCLUDED_TEAM_CODE);

  const map = new Map<number, StandingRow>();
  for (const team of activeTeams) {
    map.set(team.code, {
      teamCode: team.code,
      teamName: team.name,
      logoUrl: team.logoUrl,
      group: team.group,
      played: 0,
      actualMatchesPlayed: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      byeWins: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0,
      groupRank: 0,
      overallRank: 0,
      hasConfirmedBye: false,
    });
  }

  // Process physical finalized matches
  for (const match of matches) {
    if (match.type === 'BYE') continue;
    if (!match.finalized || match.status !== 'FINISHED') continue;
    if (match.homeTeamCode === null || match.awayTeamCode === null) continue;
    if (match.homeScore === null || match.awayScore === null) continue;

    const home = map.get(match.homeTeamCode);
    const away = map.get(match.awayTeamCode);
    if (!home || !away) continue;

    const hs = Math.max(0, match.homeScore);
    const as = Math.max(0, match.awayScore);

    home.played += 1;
    home.actualMatchesPlayed += 1;
    home.goalsFor += hs;
    home.goalsAgainst += as;
    home.goalDifference = home.goalsFor - home.goalsAgainst;

    away.played += 1;
    away.actualMatchesPlayed += 1;
    away.goalsFor += as;
    away.goalsAgainst += hs;
    away.goalDifference = away.goalsFor - away.goalsAgainst;

    if (hs > as) {
      home.wins += 1;
      home.points += 3;
      away.losses += 1;
    } else if (hs < as) {
      away.wins += 1;
      away.points += 3;
      home.losses += 1;
    } else {
      home.draws += 1;
      home.points += 1;
      away.draws += 1;
      away.points += 1;
    }
  }

  // Process confirmed bye (awarded exactly once, zero fictional goals)
  const byeMatch = matches.find((m) => m.id === 'A-BYE' || m.type === 'BYE');
  const byeTeamCode =
    byeMatch && byeMatch.finalized && byeMatch.status === 'BYE_CONFIRMED'
      ? byeMatch.homeTeamCode
      : draw?.byeConfirmed && draw.positionE
        ? draw.positionE
        : null;

  if (byeTeamCode !== null) {
    const byeTeam = map.get(byeTeamCode);
    if (byeTeam) {
      byeTeam.played += 1;
      byeTeam.wins += 1;
      byeTeam.byeWins = 1;
      byeTeam.points += 3;
      byeTeam.hasConfirmedBye = true;
    }
  }

  const allSorted = sortStandings(Array.from(map.values()));
  allSorted.forEach((row, index) => {
    row.overallRank = index + 1;
  });

  const groupASorted = sortStandings(allSorted.filter((r) => r.group === 'A'));
  groupASorted.forEach((row, index) => {
    row.groupRank = index + 1;
  });

  const groupBSorted = sortStandings(allSorted.filter((r) => r.group === 'B'));
  groupBSorted.forEach((row, index) => {
    row.groupRank = index + 1;
  });

  return {
    overall: allSorted,
    groupA: groupASorted,
    groupB: groupBSorted,
  };
}

export function calculateCompetitionProgress(
  matches: MatchData[],
  draw?: GroupADrawData | null
): CompetitionProgress {
  const physicalMatches = matches.filter((m) => m.type !== 'BYE');
  const completedPhysicalMatches = physicalMatches.filter(
    (m) => m.finalized && m.status === 'FINISHED'
  ).length;
  const liveMatchesCount = physicalMatches.filter(
    (m) => m.status === 'LIVE' || m.status === 'HALFTIME' || m.status === 'PAUSED'
  ).length;

  const byeMatch = matches.find((m) => m.id === 'A-BYE' || m.type === 'BYE');
  const byeConfirmed = Boolean(
    (byeMatch && byeMatch.finalized && byeMatch.status === 'BYE_CONFIRMED') || draw?.byeConfirmed
  );

  const totalPhysicalMatches = physicalMatches.length || 27;
  const totalResultRecords = totalPhysicalMatches + 1;
  const completedResultRecords = completedPhysicalMatches + (byeConfirmed ? 1 : 0);
  const percentage = Math.round((completedResultRecords / totalResultRecords) * 100);

  return {
    totalPhysicalMatches,
    completedPhysicalMatches,
    liveMatchesCount,
    byeConfirmed,
    totalResultRecords,
    completedResultRecords,
    percentage,
  };
}

export function validateMatchStatusTransition(
  currentStatus: MatchStatus,
  nextStatus: MatchStatus,
  type: MatchData['type']
): { valid: boolean; error?: string } {
  if (type === 'BYE') {
    const allowedBye = new Set<MatchStatus>(['WAITING_DRAW', 'SCHEDULED', 'BYE_CONFIRMED']);
    if (!allowedBye.has(nextStatus)) {
      return { valid: false, error: 'รายการชนะบายไม่สามารถเปลี่ยนเป็นสถานะนี้ได้' };
    }
    return { valid: true };
  }

  if (currentStatus === 'WAITING_DRAW' && nextStatus !== 'SCHEDULED') {
    return { valid: false, error: 'กรุณาบันทึกผลจับฉลากสาย A ก่อนเริ่มการแข่งขัน' };
  }

  const allowedTransitions: Record<MatchStatus, MatchStatus[]> = {
    WAITING_DRAW: ['SCHEDULED'],
    SCHEDULED: ['LIVE', 'POSTPONED', 'SCHEDULED'],
    POSTPONED: ['SCHEDULED', 'LIVE'],
    LIVE: ['HALFTIME', 'PAUSED', 'FINISHED'],
    HALFTIME: ['LIVE', 'PAUSED', 'FINISHED'],
    PAUSED: ['LIVE', 'HALFTIME', 'FINISHED', 'POSTPONED'],
    FINISHED: ['FINISHED', 'LIVE'], // Reopening allowed explicitly by admin
    BYE_CONFIRMED: ['BYE_CONFIRMED'],
  };

  if (!allowedTransitions[currentStatus]?.includes(nextStatus)) {
    return { valid: false, error: `ไม่สามารถเปลี่ยนสถานะจาก ${currentStatus} เป็น ${nextStatus}` };
  }
  return { valid: true };
}

export function isTournamentComplete(
  matches: MatchData[],
  draw: GroupADrawData | null | undefined,
  standings: StandingRow[],
  season?: SeasonData | null
): { ready: boolean; completed: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const physicalMatches = matches.filter((m) => m.type !== 'BYE');

  if (physicalMatches.length !== 27) {
    reasons.push(`จำนวนแมตช์ไม่ครบ 27 นัด (พบ ${physicalMatches.length} นัด)`);
  }

  const unfinalized = physicalMatches.filter((m) => !m.finalized || m.status !== 'FINISHED');
  if (unfinalized.length > 0) {
    reasons.push(`ยังมีแมตช์ที่ยังไม่ยืนยันผลอีก ${unfinalized.length} นัด`);
  }

  const byeMatch = matches.find((m) => m.id === 'A-BYE' || m.type === 'BYE');
  const byeConfirmed = Boolean(
    byeMatch && byeMatch.finalized && byeMatch.status === 'BYE_CONFIRMED' && byeMatch.homeTeamCode
  );
  if (!byeConfirmed && !draw?.byeConfirmed) {
    reasons.push('ยังไม่ได้ยืนยันผลชนะบายของสาย A');
  }

  if (standings.length !== 11) {
    reasons.push(`จำนวนทีมในตารางคะแนนต้องมี 11 ทีม (พบ ${standings.length} ทีม)`);
  } else {
    const incompleteTeams = standings.filter((s) => s.played !== 5);
    if (incompleteTeams.length > 0) {
      reasons.push(
        `ทีมที่ยังนับผลไม่ครบ 5 นัด: ${incompleteTeams.map((t) => t.teamCode).join(', ')}`
      );
    }
  }

  const ready = reasons.length === 0;
  const completed = ready && season?.tournamentStatus === 'COMPLETED';
  return { ready, completed, reasons };
}

export interface ResetCompetitionSummary {
  activeTeams: number;
  totalPhysicalMatches: number;
  completedPhysicalMatches: number;
  liveMatchesCount: number;
  allTeamsPointsZero: boolean;
  drawStatus: 'PENDING';
  byeConfirmed: false;
}

export interface ResetCompetitionStateResult {
  season: SeasonData;
  draw: GroupADrawData;
  matches: MatchData[];
  standings: {
    overall: StandingRow[];
    groupA: StandingRow[];
    groupB: StandingRow[];
  };
  progress: CompetitionProgress;
  summary: ResetCompetitionSummary;
}

/**
 * Computes a clean pre-tournament state for season 2026 while preserving
 * all permanent configuration (event info, teams, logos, matchDurationMinutes,
 * organizer notes, scheduled kickoff times, field/group assignments, and version guards).
 */
export function buildResetCompetitionState(params?: {
  currentSeason?: SeasonData | null;
  currentDraw?: GroupADrawData | null;
  currentMatches?: MatchData[];
}): ResetCompetitionStateResult {
  const existingMatchesMap = new Map<string, MatchData>();
  for (const m of params?.currentMatches ?? []) {
    existingMatchesMap.set(m.id, m);
  }

  const currentSeason = params?.currentSeason;
  const resetSeason: SeasonData = {
    seasonId: INITIAL_SEASON.seasonId,
    eventName: INITIAL_SEASON.eventName,
    eventDate: INITIAL_SEASON.eventDate,
    timezone: INITIAL_SEASON.timezone,
    activeTeamCount: INITIAL_SEASON.activeTeamCount,
    physicalMatchCount: INITIAL_SEASON.physicalMatchCount,
    tournamentStatus: 'UPCOMING',
    matchDurationMinutes: currentSeason?.matchDurationMinutes ?? INITIAL_SEASON.matchDurationMinutes ?? 20,
    notes: currentSeason?.notes ?? INITIAL_SEASON.notes ?? '',
    completedAt: null,
    completedBy: null,
    version: Math.max(1, (currentSeason?.version ?? 1) + 1),
  };

  const currentDraw = params?.currentDraw;
  const resetDraw: GroupADrawData = {
    positionA: null,
    positionB: null,
    positionC: null,
    positionD: null,
    positionE: null,
    status: 'PENDING',
    byeConfirmed: false,
    confirmedAt: null,
    confirmedBy: null,
    version: Math.max(1, (currentDraw?.version ?? 1) + 1),
  };

  const resetMatches: MatchData[] = OFFICIAL_FIXTURES.map((template) => {
    const prev = existingMatchesMap.get(template.id);
    const isUnassignedSlot =
      template.type === 'BYE' || template.homeTeamCode === null || template.awayTeamCode === null;

    const eligibility = isUnassignedSlot
      ? { eligibleTeam: null, penaltyAttempts: 0 as const }
      : calculatePenaltyEligibility(template.homeTeamCode, template.awayTeamCode);

    return {
      id: template.id,
      matchNumber: template.matchNumber,
      group: template.group,
      field: template.field,
      session: template.session,
      type: template.type,
      homeTeamCode: template.homeTeamCode,
      awayTeamCode: template.awayTeamCode,
      scheduledKickoff: template.scheduledKickoff,
      actualStartedAt: null,
      finishedAt: null,
      finalizedAt: null,
      status: isUnassignedSlot ? 'WAITING_DRAW' : 'SCHEDULED',
      homeNormalGoals: 0,
      awayNormalGoals: 0,
      homeScore: null,
      awayScore: null,
      penaltyEligibleTeam: eligibility.eligibleTeam,
      penaltyOutcome: eligibility.eligibleTeam !== null ? 'PENDING' : 'NOT_APPLICABLE',
      penaltyGoal: 0,
      penaltyReason: null,
      correctionReason: null,
      finalized: false,
      version: Math.max(1, (prev?.version ?? 1) + 1),
    };
  });

  const standings = calculateStandings(OFFICIAL_TEAMS, resetMatches, resetDraw);
  const progress = calculateCompetitionProgress(resetMatches, resetDraw);

  return {
    season: resetSeason,
    draw: resetDraw,
    matches: resetMatches,
    standings,
    progress,
    summary: {
      activeTeams: standings.overall.length,
      totalPhysicalMatches: progress.totalPhysicalMatches,
      completedPhysicalMatches: progress.completedPhysicalMatches,
      liveMatchesCount: progress.liveMatchesCount,
      allTeamsPointsZero: standings.overall.every((row) => row.points === 0 && row.played === 0),
      drawStatus: 'PENDING',
      byeConfirmed: false,
    },
  };
}

