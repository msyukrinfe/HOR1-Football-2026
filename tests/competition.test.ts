import { describe, expect, it } from 'vitest';
import {
  ALL_ACTIVE_TEAM_CODES,
  EVENT_INFO,
  EXCLUDED_TEAM_CODE,
  GROUP_A_CODES,
  GROUP_B_CODES,
  INITIAL_SEASON,
  OFFICIAL_FIXTURES,
  OFFICIAL_TEAMS,
} from '../src/lib/competition/constants';
import {
  applyGroupADrawToMatches,
  buildResetCompetitionState,
  calculateCompetitionProgress,
  calculateMatchScore,
  calculatePenaltyEligibility,
  calculateStandings,
  canModifyGroupADraw,
  isTournamentComplete,
  sortStandings,
  validateGroupADraw,
  validateMatchStatusTransition,
} from '../src/lib/competition/engine';
import { resolveFirebaseRuntimeConfig } from '../src/lib/firebase/config';
import { toThaiFirebaseError } from '../src/lib/firebase/errors';
import type { GroupADrawData, MatchData } from '../src/lib/types/competition';
import { groupADrawSchema, loginFormSchema, matchScoreUpdateSchema } from '../src/lib/validation/schemas';

function cloneFixtures(): MatchData[] {
  return OFFICIAL_FIXTURES.map((m) => ({ ...m }));
}

function finalizeMatch(
  matches: MatchData[],
  matchId: string,
  homeNormalGoals: number,
  awayNormalGoals: number,
  penaltyOutcome?: MatchData['penaltyOutcome']
): MatchData[] {
  return matches.map((m) => {
    if (m.id !== matchId) return m;
    const outcome = penaltyOutcome ?? m.penaltyOutcome;
    const computed = calculateMatchScore({
      homeNormalGoals,
      awayNormalGoals,
      homeCode: m.homeTeamCode,
      awayCode: m.awayTeamCode,
      penaltyEligibleTeam: m.penaltyEligibleTeam,
      penaltyOutcome: outcome,
    });
    return {
      ...m,
      status: 'FINISHED',
      homeNormalGoals,
      awayNormalGoals,
      homeScore: computed.homeScore,
      awayScore: computed.awayScore,
      penaltyOutcome: outcome,
      penaltyGoal: computed.penaltyGoal,
      finalized: true,
    };
  });
}

describe('HOR 1 Football 2026 — Official Teams & Fixtures', () => {
  it('contains exactly 11 active teams and completely excludes Team 38', () => {
    expect(OFFICIAL_TEAMS).toHaveLength(11);
    expect(ALL_ACTIVE_TEAM_CODES).toEqual([37, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48]);
    expect(GROUP_A_CODES).toEqual([37, 39, 40, 41, 42]);
    expect(GROUP_B_CODES).toEqual([43, 44, 45, 46, 47, 48]);
    expect(OFFICIAL_TEAMS.some((t) => t.code === EXCLUDED_TEAM_CODE)).toBe(false);
    expect(OFFICIAL_TEAMS.every((t) => t.active)).toBe(true);
    expect(EVENT_INFO.activeTeamCount).toBe(11);
  });

  it('has exact 27 physical matches + 1 A-BYE record (28 total records) without Team 38', () => {
    const physical = OFFICIAL_FIXTURES.filter((m) => m.type !== 'BYE');
    const byes = OFFICIAL_FIXTURES.filter((m) => m.type === 'BYE');
    const groupAMorning = OFFICIAL_FIXTURES.filter((m) => m.group === 'A' && m.session === 'MORNING');
    const groupAAfternoon = OFFICIAL_FIXTURES.filter(
      (m) => m.group === 'A' && m.session === 'AFTERNOON' && m.type !== 'BYE'
    );
    const groupB = OFFICIAL_FIXTURES.filter((m) => m.group === 'B');

    expect(OFFICIAL_FIXTURES).toHaveLength(28);
    expect(physical).toHaveLength(27);
    expect(byes).toHaveLength(1);
    expect(byes[0].id).toBe('A-BYE');
    expect(groupAMorning).toHaveLength(10);
    expect(groupAAfternoon).toHaveLength(2);
    expect(groupB).toHaveLength(15);

    expect(
      OFFICIAL_FIXTURES.some(
        (m) => m.homeTeamCode === EXCLUDED_TEAM_CODE || m.awayTeamCode === EXCLUDED_TEAM_CODE
      )
    ).toBe(false);
  });

  it('gives every Group A team 4 morning matches and every Group B team 5 matches', () => {
    for (const code of GROUP_A_CODES) {
      const count = OFFICIAL_FIXTURES.filter(
        (m) =>
          m.group === 'A' &&
          m.session === 'MORNING' &&
          (m.homeTeamCode === code || m.awayTeamCode === code)
      ).length;
      expect(count).toBe(4);
    }

    for (const code of GROUP_B_CODES) {
      const count = OFFICIAL_FIXTURES.filter(
        (m) => m.group === 'B' && (m.homeTeamCode === code || m.awayTeamCode === code)
      ).length;
      expect(count).toBe(5);
    }
  });

  it('matches exact official pairings and Bangkok kickoff times for A01, A10, A11, B01, B15', () => {
    const byId = Object.fromEntries(OFFICIAL_FIXTURES.map((m) => [m.id, m]));
    expect(byId['A01'].homeTeamCode).toBe(37);
    expect(byId['A01'].awayTeamCode).toBe(39);
    expect(byId['A01'].scheduledKickoff).toBe('2026-12-06T08:30:00+07:00');
    expect(byId['A01'].field).toBe(1);

    expect(byId['A10'].homeTeamCode).toBe(39);
    expect(byId['A10'].awayTeamCode).toBe(42);
    expect(byId['A10'].scheduledKickoff).toBe('2026-12-06T11:30:00+07:00');

    expect(byId['A11'].scheduledKickoff).toBe('2026-12-06T13:30:00+07:00');
    expect(byId['A12'].scheduledKickoff).toBe('2026-12-06T13:50:00+07:00');

    expect(byId['B01'].homeTeamCode).toBe(43);
    expect(byId['B01'].awayTeamCode).toBe(44);
    expect(byId['B01'].scheduledKickoff).toBe('2026-12-06T08:30:00+07:00');
    expect(byId['B01'].field).toBe(2);

    expect(byId['B15'].homeTeamCode).toBe(43);
    expect(byId['B15'].awayTeamCode).toBe(45);
    expect(byId['B15'].scheduledKickoff).toBe('2026-12-06T14:50:00+07:00');
  });
});

describe('Pre-Match Seniority Penalty Rule (|home - away| >= 4)', () => {
  it('computes exact eligibility for required pairings and preserves order symmetry', () => {
    expect(calculatePenaltyEligibility(37, 41)).toEqual({
      yearGap: 4,
      eligibleTeam: 37,
      penaltyAttempts: 1,
    });
    expect(calculatePenaltyEligibility(41, 37)).toEqual({
      yearGap: 4,
      eligibleTeam: 37,
      penaltyAttempts: 1,
    });
    expect(calculatePenaltyEligibility(37, 42)).toEqual({
      yearGap: 5,
      eligibleTeam: 37,
      penaltyAttempts: 1,
    });
    expect(calculatePenaltyEligibility(43, 48)).toEqual({
      yearGap: 5,
      eligibleTeam: 43,
      penaltyAttempts: 1,
    });
    expect(calculatePenaltyEligibility(48, 44)).toEqual({
      yearGap: 4,
      eligibleTeam: 44,
      penaltyAttempts: 1,
    });
    expect(calculatePenaltyEligibility(39, 42)).toEqual({
      yearGap: 3,
      eligibleTeam: null,
      penaltyAttempts: 0,
    });
    expect(calculatePenaltyEligibility(null, 40)).toEqual({
      yearGap: 0,
      eligibleTeam: null,
      penaltyAttempts: 0,
    });
  });

  it('adds max +1 goal when SCORED and 0 when MISSED or WAIVED, never double-counting', () => {
    const scored = calculateMatchScore({
      homeNormalGoals: 1,
      awayNormalGoals: 2,
      homeCode: 37,
      awayCode: 41,
      penaltyEligibleTeam: 37,
      penaltyOutcome: 'SCORED',
    });
    expect(scored).toEqual({ homeScore: 2, awayScore: 2, penaltyGoal: 1 });

    // Re-evaluating with same inputs must stay 2-2 (idempotent)
    const scoredRepeat = calculateMatchScore({
      homeNormalGoals: 1,
      awayNormalGoals: 2,
      homeCode: 37,
      awayCode: 41,
      penaltyEligibleTeam: 37,
      penaltyOutcome: 'SCORED',
    });
    expect(scoredRepeat).toEqual({ homeScore: 2, awayScore: 2, penaltyGoal: 1 });

    const missed = calculateMatchScore({
      homeNormalGoals: 0,
      awayNormalGoals: 1,
      homeCode: 44,
      awayCode: 48,
      penaltyEligibleTeam: 44,
      penaltyOutcome: 'MISSED',
    });
    expect(missed).toEqual({ homeScore: 0, awayScore: 1, penaltyGoal: 0 });

    const awayBonus = calculateMatchScore({
      homeNormalGoals: 2,
      awayNormalGoals: 0,
      homeCode: 41,
      awayCode: 37,
      penaltyEligibleTeam: 37,
      penaltyOutcome: 'SCORED',
    });
    expect(awayBonus).toEqual({ homeScore: 2, awayScore: 1, penaltyGoal: 1 });
  });
});

describe('Group A Manual Draw & Bye Logic', () => {
  it('validates 5 unique Group A teams and rejects duplicates, Team 38, or Group B teams', () => {
    expect(
      validateGroupADraw({
        positionA: 37,
        positionB: 39,
        positionC: 40,
        positionD: 41,
        positionE: 42,
      }).valid
    ).toBe(true);

    expect(
      validateGroupADraw({
        positionA: 37,
        positionB: 37,
        positionC: 40,
        positionD: 41,
        positionE: 42,
      }).valid
    ).toBe(false);

    expect(
      validateGroupADraw({
        positionA: 38,
        positionB: 39,
        positionC: 40,
        positionD: 41,
        positionE: 42,
      }).valid
    ).toBe(false);

    expect(
      validateGroupADraw({
        positionA: 43,
        positionB: 39,
        positionC: 40,
        positionD: 41,
        positionE: 42,
      }).valid
    ).toBe(false);

    expect(
      validateGroupADraw({
        positionA: 37,
        positionB: 39,
        positionC: 40,
        positionD: 41,
        positionE: null,
      }).valid
    ).toBe(false);
  });

  it('maps A vs C -> A11, B vs D -> A12, E -> A-BYE and calculates pre-match penalty eligibility', () => {
    const updated = applyGroupADrawToMatches(cloneFixtures(), {
      positionA: 37,
      positionB: 39,
      positionC: 41,
      positionD: 42,
      positionE: 40,
    });
    const byId = Object.fromEntries(updated.map((m) => [m.id, m]));

    expect(byId['A11'].homeTeamCode).toBe(37);
    expect(byId['A11'].awayTeamCode).toBe(41);
    expect(byId['A11'].status).toBe('SCHEDULED');
    expect(byId['A11'].penaltyEligibleTeam).toBe(37); // |37 - 41| = 4
    expect(byId['A11'].penaltyOutcome).toBe('PENDING');

    expect(byId['A12'].homeTeamCode).toBe(39);
    expect(byId['A12'].awayTeamCode).toBe(42);
    expect(byId['A12'].status).toBe('SCHEDULED');
    expect(byId['A12'].penaltyEligibleTeam).toBeNull(); // |39 - 42| = 3
    expect(byId['A12'].penaltyOutcome).toBe('NOT_APPLICABLE');

    expect(byId['A-BYE'].homeTeamCode).toBe(40);
    expect(byId['A-BYE'].awayTeamCode).toBeNull();
    expect(byId['A-BYE'].status).toBe('SCHEDULED');
  });

  it('prevents draw modification once A11, A12, or A-BYE is live, finished, or bye-confirmed', () => {
    const base = applyGroupADrawToMatches(cloneFixtures(), {
      positionA: 37,
      positionB: 39,
      positionC: 40,
      positionD: 41,
      positionE: 42,
    });
    expect(canModifyGroupADraw(base).allowed).toBe(true);

    const liveA11 = base.map((m) => (m.id === 'A11' ? { ...m, status: 'LIVE' as const } : m));
    expect(canModifyGroupADraw(liveA11).allowed).toBe(false);

    const byeConfirmed = base.map((m) =>
      m.id === 'A-BYE' ? { ...m, status: 'BYE_CONFIRMED' as const, finalized: true } : m
    );
    expect(canModifyGroupADraw(byeConfirmed).allowed).toBe(false);
  });
});

describe('Standings, Seniority Tiebreaker & Live/Final Isolation', () => {
  it('awards 0 points initially for unplayed/live matches and does not include LIVE matches in standings', () => {
    let matches = cloneFixtures();
    matches = matches.map((m) =>
      m.id === 'A01'
        ? {
            ...m,
            status: 'LIVE',
            homeNormalGoals: 3,
            awayNormalGoals: 0,
            homeScore: 3,
            awayScore: 0,
            finalized: false,
          }
        : m
    );

    const standings = calculateStandings(OFFICIAL_TEAMS, matches, null);
    expect(standings.overall).toHaveLength(11);
    expect(standings.overall.every((r) => r.points === 0 && r.played === 0)).toBe(true);
  });

  it('ranks tied teams strictly by seniority (smaller Number(teamCode) higher), ignoring goal difference', () => {
    let matches = cloneFixtures();
    // Team 40 beats 41 (1-0) -> 40 has 3 pts (+1 GD)
    matches = finalizeMatch(matches, 'A02', 1, 0);
    // Team 47 beats 48 (5-0) -> 47 has 3 pts (+5 GD)
    matches = finalizeMatch(matches, 'B03', 5, 0, 'MISSED');
    // Team 43 beats 44 (4-0) -> 43 has 3 pts (+4 GD)
    matches = finalizeMatch(matches, 'B01', 4, 0);

    const standings = calculateStandings(OFFICIAL_TEAMS, matches, null);
    const rank40 = standings.overall.find((r) => r.teamCode === 40)!;
    const rank43 = standings.overall.find((r) => r.teamCode === 43)!;
    const rank47 = standings.overall.find((r) => r.teamCode === 47)!;

    expect(rank40.points).toBe(3);
    expect(rank43.points).toBe(3);
    expect(rank47.points).toBe(3);
    // Team 40 (+1 GD) must outrank both Team 43 (+4 GD) and Team 47 (+5 GD)
    expect(rank40.overallRank).toBeLessThan(rank43.overallRank);
    expect(rank43.overallRank).toBeLessThan(rank47.overallRank);

    // Direct sortStandings check
    const sorted = sortStandings([
      { teamCode: 47, points: 9 },
      { teamCode: 40, points: 9 },
      { teamCode: 43, points: 9 },
    ]);
    expect(sorted.map((x) => x.teamCode)).toEqual([40, 43, 47]);
  });

  it('adds +3 points and 0 fictional goals for confirmed bye without double counting', () => {
    let matches = applyGroupADrawToMatches(cloneFixtures(), {
      positionA: 37,
      positionB: 39,
      positionC: 40,
      positionD: 41,
      positionE: 42,
    });
    matches = matches.map((m) =>
      m.id === 'A-BYE' ? { ...m, status: 'BYE_CONFIRMED', finalized: true } : m
    );
    const draw: GroupADrawData = {
      positionA: 37,
      positionB: 39,
      positionC: 40,
      positionD: 41,
      positionE: 42,
      status: 'CONFIRMED',
      byeConfirmed: true,
      version: 2,
    };

    const standings = calculateStandings(OFFICIAL_TEAMS, matches, draw);
    const team42 = standings.overall.find((r) => r.teamCode === 42)!;

    expect(team42.points).toBe(3);
    expect(team42.played).toBe(1);
    expect(team42.actualMatchesPlayed).toBe(0);
    expect(team42.byeWins).toBe(1);
    expect(team42.wins).toBe(1);
    expect(team42.goalsFor).toBe(0);
    expect(team42.goalsAgainst).toBe(0);
    expect(team42.hasConfirmedBye).toBe(true);
  });

  it('reflects score corrections accurately when a match is reopened and re-finalized', () => {
    let matches = cloneFixtures();
    matches = finalizeMatch(matches, 'A01', 2, 1);
    let standings = calculateStandings(OFFICIAL_TEAMS, matches, null);
    expect(standings.overall.find((r) => r.teamCode === 37)?.points).toBe(3);
    expect(standings.overall.find((r) => r.teamCode === 39)?.points).toBe(0);

    // Reopen and correct to 1-2 for Team 39
    matches = finalizeMatch(matches, 'A01', 1, 2);
    standings = calculateStandings(OFFICIAL_TEAMS, matches, null);
    expect(standings.overall.find((r) => r.teamCode === 37)?.points).toBe(0);
    expect(standings.overall.find((r) => r.teamCode === 39)?.points).toBe(3);
    expect(standings.overall.find((r) => r.teamCode === 37)?.played).toBe(1);
  });
});

describe('Competition Progress, Transitions & Tournament Completion', () => {
  it('validates status transitions and allows completion only when 27 physical matches + bye are finalized', () => {
    expect(validateMatchStatusTransition('WAITING_DRAW', 'LIVE', 'EXTRA').valid).toBe(false);
    expect(validateMatchStatusTransition('SCHEDULED', 'LIVE', 'REGULAR').valid).toBe(true);
    expect(validateMatchStatusTransition('FINISHED', 'LIVE', 'REGULAR').valid).toBe(true); // Reopen allowed
    expect(validateMatchStatusTransition('SCHEDULED', 'BYE_CONFIRMED', 'BYE').valid).toBe(true);
    expect(validateMatchStatusTransition('SCHEDULED', 'LIVE', 'BYE').valid).toBe(false);

    let matches = applyGroupADrawToMatches(cloneFixtures(), {
      positionA: 37,
      positionB: 39,
      positionC: 40,
      positionD: 41,
      positionE: 42,
    });

    // Finalize 26 physical matches (leave B15 unfinalized)
    for (const m of matches) {
      if (m.type !== 'BYE' && m.id !== 'B15') {
        matches = finalizeMatch(matches, m.id, 1, 0, m.penaltyEligibleTeam ? 'MISSED' : 'NOT_APPLICABLE');
      }
    }
    matches = matches.map((m) =>
      m.id === 'A-BYE' ? { ...m, status: 'BYE_CONFIRMED', finalized: true } : m
    );
    const draw: GroupADrawData = {
      positionA: 37,
      positionB: 39,
      positionC: 40,
      positionD: 41,
      positionE: 42,
      status: 'CONFIRMED',
      byeConfirmed: true,
      version: 2,
    };

    let standings = calculateStandings(OFFICIAL_TEAMS, matches, draw);
    let completion = isTournamentComplete(matches, draw, standings.overall, INITIAL_SEASON);
    expect(completion.ready).toBe(false);

    // Finalize remaining B15
    matches = finalizeMatch(matches, 'B15', 0, 0);
    standings = calculateStandings(OFFICIAL_TEAMS, matches, draw);
    completion = isTournamentComplete(matches, draw, standings.overall, {
      ...INITIAL_SEASON,
      tournamentStatus: 'COMPLETED',
    });
    expect(completion.ready).toBe(true);
    expect(completion.completed).toBe(true);
    expect(standings.overall.every((s) => s.played === 5)).toBe(true);

    const progress = calculateCompetitionProgress(matches, draw);
    expect(progress.completedPhysicalMatches).toBe(27);
    expect(progress.completedResultRecords).toBe(28);
    expect(progress.percentage).toBe(100);
  });
});

describe('Zod Validation & Error Localization', () => {
  it('validates login form, Group A draw, and score bounds properly', () => {
    expect(loginFormSchema.safeParse({ username: 'admin', password: 'password123' }).success).toBe(true);
    expect(loginFormSchema.safeParse({ username: '', password: '123' }).success).toBe(false);

    expect(
      groupADrawSchema.safeParse({
        positionA: 37,
        positionB: 39,
        positionC: 40,
        positionD: 41,
        positionE: 42,
      }).success
    ).toBe(true);
    expect(
      groupADrawSchema.safeParse({
        positionA: 38,
        positionB: 39,
        positionC: 40,
        positionD: 41,
        positionE: 42,
      }).success
    ).toBe(false);

    expect(
      matchScoreUpdateSchema.safeParse({
        homeNormalGoals: -1,
        awayNormalGoals: 0,
        penaltyOutcome: 'NOT_APPLICABLE',
      }).success
    ).toBe(false);
  });

  it('extracts clean Thai messages from wrapped FirestoreErrorInfo JSON', () => {
    const wrapped = new Error(
      JSON.stringify({
        error: 'permission-denied: Missing or insufficient permissions',
        operationType: 'update',
        path: 'seasons/2026/matches/A01',
      })
    );
    expect(toThaiFirebaseError(wrapped)).toContain('ไม่มีสิทธิ์ดำเนินการ');

    const customWrapped = new Error(
      JSON.stringify({
        error: 'ยังไม่ได้บันทึกผลจับฉลากสาย A',
        operationType: 'write',
        path: 'seasons/2026/matches/A-BYE',
      })
    );
    expect(toThaiFirebaseError(customWrapped)).toBe('ยังไม่ได้บันทึกผลจับฉลากสาย A');

    expect(toThaiFirebaseError(new Error('Firebase Database ID is not configured'))).toContain(
      'NEXT_PUBLIC_FIREBASE_DATABASE_ID'
    );
    expect(
      toThaiFirebaseError(
        new Error('The database (default) does not exist for project darus-care-eba27.')
      )
    ).toContain('NEXT_PUBLIC_FIREBASE_DATABASE_ID');
  });
});

describe('Named Cloud Firestore Database Configuration', () => {
  it('connects explicitly when NEXT_PUBLIC_FIREBASE_DATABASE_ID is provided', () => {
    const res = resolveFirebaseRuntimeConfig({
      NEXT_PUBLIC_FIREBASE_API_KEY: 'test-api-key',
      NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'darus-care-eba27',
      NEXT_PUBLIC_FIREBASE_APP_ID: '1:123456789:web:abcdef',
      NEXT_PUBLIC_FIREBASE_DATABASE_ID: 'ai-studio-9378616f-4ef7-4ca7-b464-9d16c275edc2',
    });

    expect(res.error).toBeNull();
    expect(res.config).not.toBeNull();
    expect(res.config?.projectId).toBe('darus-care-eba27');
    expect(res.config?.firestoreDatabaseId).toBe('ai-studio-9378616f-4ef7-4ca7-b464-9d16c275edc2');
  });

  it('throws an explicit configuration error and never silently falls back to (default) when NEXT_PUBLIC_FIREBASE_DATABASE_ID is missing', () => {
    const res = resolveFirebaseRuntimeConfig({
      NEXT_PUBLIC_FIREBASE_API_KEY: 'test-api-key',
      NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'darus-care-eba27',
      NEXT_PUBLIC_FIREBASE_APP_ID: '1:123456789:web:abcdef',
    });

    expect(res.config).toBeNull();
    expect(res.error).toContain('Firebase Database ID is not configured');
  });
});

describe('Reset Competition Data Lifecycle', () => {
  it('resets populated test tournament (matches, pre-match penalty, Group A draw, bye, champion) back to clean pre-competition state', () => {
    // 1-5: Simulate populated test tournament with draw, bye, pre-match penalty, live & completed matches
    let testMatches = applyGroupADrawToMatches(cloneFixtures(), {
      positionA: 37,
      positionB: 39,
      positionC: 41,
      positionD: 42,
      positionE: 40,
    });

    // Finalize every physical match; score pre-match penalty on A06 (37 vs 41) & B03 (47 vs 48 has gap 1, B05 44 vs 48 gap 4)
    for (const m of testMatches) {
      if (m.type === 'BYE') continue;
      const pen = m.penaltyEligibleTeam ? 'SCORED' : 'NOT_APPLICABLE';
      testMatches = finalizeMatch(testMatches, m.id, 2, 1, pen);
      testMatches = testMatches.map((item) =>
        item.id === m.id
          ? {
              ...item,
              actualStartedAt: '2026-12-06T08:30:00+07:00',
              finishedAt: '2026-12-06T08:50:00+07:00',
              finalizedAt: '2026-12-06T08:51:00+07:00',
              correctionReason: 'test correction',
              penaltyReason: 'test note',
              version: 5,
            }
          : item
      );
    }
    testMatches = testMatches.map((m) =>
      m.id === 'A-BYE'
        ? { ...m, status: 'BYE_CONFIRMED', finalized: true, finalizedAt: '2026-12-06T14:00:00+07:00', version: 3 }
        : m
    );

    const testDraw: GroupADrawData = {
      positionA: 37,
      positionB: 39,
      positionC: 41,
      positionD: 42,
      positionE: 40,
      status: 'CONFIRMED',
      byeConfirmed: true,
      confirmedAt: '2026-12-06T12:00:00+07:00',
      confirmedBy: 'admin-uid',
      version: 4,
    };

    const testSeason = {
      ...INITIAL_SEASON,
      tournamentStatus: 'COMPLETED' as const,
      matchDurationMinutes: 25,
      notes: 'Preserve organizer announcement',
      completedAt: '2026-12-06T16:00:00+07:00',
      completedBy: 'admin-uid',
      version: 9,
    };

    const preResetStandings = calculateStandings(OFFICIAL_TEAMS, testMatches, testDraw);
    expect(preResetStandings.overall.some((r) => r.points > 0)).toBe(true);
    expect(preResetStandings.overall.find((r) => r.teamCode === 40)?.hasConfirmedBye).toBe(true);

    // 6. Execute reset
    const reset = buildResetCompetitionState({
      currentSeason: testSeason,
      currentDraw: testDraw,
      currentMatches: testMatches,
    });

    // 7. All 11 active teams have 0 points & 0 played; Team 38 excluded; seniority order preserved
    expect(reset.standings.overall).toHaveLength(11);
    expect(reset.standings.groupA).toHaveLength(5);
    expect(reset.standings.groupB).toHaveLength(6);
    expect(reset.standings.overall.some((r) => r.teamCode === EXCLUDED_TEAM_CODE)).toBe(false);
    expect(
      reset.standings.overall.every(
        (r) =>
          r.points === 0 &&
          r.played === 0 &&
          r.actualMatchesPlayed === 0 &&
          r.wins === 0 &&
          r.draws === 0 &&
          r.losses === 0 &&
          r.byeWins === 0 &&
          r.goalsFor === 0 &&
          r.goalsAgainst === 0 &&
          r.goalDifference === 0 &&
          !r.hasConfirmedBye
      )
    ).toBe(true);
    expect(reset.standings.overall.map((r) => r.teamCode)).toEqual([
      37, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48,
    ]);

    // 8-9. All 27 physical matches + A-BYE restored to unplayed initial state without finalized 0-0
    expect(reset.matches).toHaveLength(28);
    const byId = Object.fromEntries(reset.matches.map((m) => [m.id, m]));

    expect(byId['A11'].homeTeamCode).toBeNull();
    expect(byId['A11'].awayTeamCode).toBeNull();
    expect(byId['A11'].status).toBe('WAITING_DRAW');
    expect(byId['A11'].scheduledKickoff).toBe('2026-12-06T13:30:00+07:00');
    expect(byId['A11'].penaltyEligibleTeam).toBeNull();
    expect(byId['A11'].penaltyOutcome).toBe('NOT_APPLICABLE');

    expect(byId['A12'].homeTeamCode).toBeNull();
    expect(byId['A12'].awayTeamCode).toBeNull();
    expect(byId['A12'].status).toBe('WAITING_DRAW');
    expect(byId['A12'].scheduledKickoff).toBe('2026-12-06T13:50:00+07:00');
    expect(byId['A12'].penaltyEligibleTeam).toBeNull();

    expect(byId['A-BYE'].homeTeamCode).toBeNull();
    expect(byId['A-BYE'].awayTeamCode).toBeNull();
    expect(byId['A-BYE'].status).toBe('WAITING_DRAW');
    expect(byId['A-BYE'].finalized).toBe(false);

    // Pre-match penalty eligibility preserved & outcome reset to PENDING for eligible assigned matches
    expect(byId['A06'].homeTeamCode).toBe(37);
    expect(byId['A06'].awayTeamCode).toBe(41);
    expect(byId['A06'].penaltyEligibleTeam).toBe(37);
    expect(byId['A06'].penaltyOutcome).toBe('PENDING');
    expect(byId['A06'].penaltyGoal).toBe(0);

    expect(byId['B12'].homeTeamCode).toBe(43);
    expect(byId['B12'].awayTeamCode).toBe(48);
    expect(byId['B12'].penaltyEligibleTeam).toBe(43);
    expect(byId['B12'].penaltyOutcome).toBe('PENDING');

    for (const m of reset.matches) {
      expect(m.finalized).toBe(false);
      expect(m.homeNormalGoals).toBe(0);
      expect(m.awayNormalGoals).toBe(0);
      expect(m.homeScore).toBeNull();
      expect(m.awayScore).toBeNull();
      expect(m.penaltyGoal).toBe(0);
      expect(m.actualStartedAt).toBeNull();
      expect(m.finishedAt).toBeNull();
      expect(m.finalizedAt).toBeNull();
      expect(m.correctionReason).toBeNull();
      expect(m.penaltyReason).toBeNull();
    }

    // Group A draw & Season overview reset while preserving settings (duration & notes)
    expect(reset.draw).toEqual({
      positionA: null,
      positionB: null,
      positionC: null,
      positionD: null,
      positionE: null,
      status: 'PENDING',
      byeConfirmed: false,
      confirmedAt: null,
      confirmedBy: null,
      version: 5,
    });
    expect(reset.season.tournamentStatus).toBe('UPCOMING');
    expect(reset.season.completedAt).toBeNull();
    expect(reset.season.completedBy).toBeNull();
    expect(reset.season.matchDurationMinutes).toBe(25);
    expect(reset.season.notes).toBe('Preserve organizer announcement');
    expect(reset.season.version).toBe(10);

    // 10. No champion declared
    const completion = isTournamentComplete(reset.matches, reset.draw, reset.standings.overall, reset.season);
    expect(completion.completed).toBe(false);
    expect(completion.ready).toBe(false);
    expect(reset.progress.completedPhysicalMatches).toBe(0);
    expect(reset.progress.liveMatchesCount).toBe(0);
    expect(reset.progress.byeConfirmed).toBe(false);

    // Version bumped on every match so stale pre-reset operations (v5) are blocked by v6
    expect(byId['A01'].version).toBe(6);

    // 15-16. Repeated reset does not duplicate records and recording new matches works cleanly
    const secondReset = buildResetCompetitionState({
      currentSeason: reset.season,
      currentDraw: reset.draw,
      currentMatches: reset.matches,
    });
    expect(secondReset.matches).toHaveLength(28);
    expect(secondReset.season.version).toBe(11);
    expect(secondReset.draw.version).toBe(6);

    const afterNewMatch = finalizeMatch(secondReset.matches, 'A01', 3, 1);
    const nextStandings = calculateStandings(OFFICIAL_TEAMS, afterNewMatch, secondReset.draw);
    expect(nextStandings.overall.find((r) => r.teamCode === 37)?.points).toBe(3);
    expect(nextStandings.overall.find((r) => r.teamCode === 39)?.points).toBe(0);
  });
});


