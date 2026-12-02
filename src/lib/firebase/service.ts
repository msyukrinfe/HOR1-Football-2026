import {
  collection,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import {
  INITIAL_SEASON,
  OFFICIAL_FIXTURES,
  OFFICIAL_TEAMS,
  SEASON_ID,
} from '../competition/constants';
import {
  applyGroupADrawToMatches,
  calculateCompetitionProgress,
  calculateMatchScore,
  calculateStandings,
  canModifyGroupADraw,
  isTournamentComplete,
  validateGroupADraw,
  validateMatchStatusTransition,
} from '../competition/engine';
import type {
  GroupADrawData,
  MatchData,
  MatchStatus,
  PenaltyOutcome,
  PublicFieldSummary,
  PublicOverviewSummary,
  PublicStandingsSummary,
  SeasonData,
  TeamData,
} from '../types/competition';
import { db } from './config';
import { handleFirestoreError, OperationType } from './errors';

export function convertTimestampToIso(val: unknown): string | null {
  if (!val) return null;
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return null;
}

export function normalizeSeasonDoc(raw: Record<string, unknown>): SeasonData {
  return {
    seasonId: String(raw.seasonId ?? SEASON_ID),
    eventName: String(raw.eventName ?? INITIAL_SEASON.eventName),
    eventDate: String(raw.eventDate ?? INITIAL_SEASON.eventDate),
    timezone: String(raw.timezone ?? INITIAL_SEASON.timezone),
    activeTeamCount: Number(raw.activeTeamCount ?? 11),
    physicalMatchCount: Number(raw.physicalMatchCount ?? 27),
    tournamentStatus: (raw.tournamentStatus as SeasonData['tournamentStatus']) ?? 'UPCOMING',
    matchDurationMinutes: typeof raw.matchDurationMinutes === 'number' ? raw.matchDurationMinutes : 20,
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    completedAt: convertTimestampToIso(raw.completedAt),
    completedBy: typeof raw.completedBy === 'string' ? raw.completedBy : null,
    updatedAt: convertTimestampToIso(raw.updatedAt) ?? undefined,
    updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : undefined,
    version: Number(raw.version ?? 1),
  };
}

export function normalizeMatchDoc(raw: Record<string, unknown>): MatchData {
  return {
    id: String(raw.id ?? ''),
    matchNumber: Number(raw.matchNumber ?? 0),
    group: (raw.group as 'A' | 'B') ?? 'A',
    field: (Number(raw.field ?? 1) === 2 ? 2 : 1),
    session: (raw.session as 'MORNING' | 'AFTERNOON') ?? 'MORNING',
    type: (raw.type as MatchData['type']) ?? 'REGULAR',
    homeTeamCode: typeof raw.homeTeamCode === 'number' ? raw.homeTeamCode : null,
    awayTeamCode: typeof raw.awayTeamCode === 'number' ? raw.awayTeamCode : null,
    scheduledKickoff: typeof raw.scheduledKickoff === 'string' ? raw.scheduledKickoff : null,
    actualStartedAt: typeof raw.actualStartedAt === 'string' ? raw.actualStartedAt : null,
    finishedAt: typeof raw.finishedAt === 'string' ? raw.finishedAt : null,
    finalizedAt: typeof raw.finalizedAt === 'string' ? raw.finalizedAt : null,
    status: (raw.status as MatchStatus) ?? 'SCHEDULED',
    homeNormalGoals: Number(raw.homeNormalGoals ?? 0),
    awayNormalGoals: Number(raw.awayNormalGoals ?? 0),
    homeScore: typeof raw.homeScore === 'number' ? raw.homeScore : null,
    awayScore: typeof raw.awayScore === 'number' ? raw.awayScore : null,
    penaltyEligibleTeam: typeof raw.penaltyEligibleTeam === 'number' ? raw.penaltyEligibleTeam : null,
    penaltyOutcome: (raw.penaltyOutcome as PenaltyOutcome) ?? 'NOT_APPLICABLE',
    penaltyGoal: Number(raw.penaltyGoal ?? 0),
    penaltyReason: typeof raw.penaltyReason === 'string' ? raw.penaltyReason : null,
    correctionReason: typeof raw.correctionReason === 'string' ? raw.correctionReason : null,
    finalized: Boolean(raw.finalized),
    version: Number(raw.version ?? 1),
    updatedAt: convertTimestampToIso(raw.updatedAt) ?? undefined,
    updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : undefined,
  };
}

export function normalizeDrawDoc(raw: Record<string, unknown>): GroupADrawData {
  return {
    positionA: typeof raw.positionA === 'number' ? raw.positionA : null,
    positionB: typeof raw.positionB === 'number' ? raw.positionB : null,
    positionC: typeof raw.positionC === 'number' ? raw.positionC : null,
    positionD: typeof raw.positionD === 'number' ? raw.positionD : null,
    positionE: typeof raw.positionE === 'number' ? raw.positionE : null,
    status: raw.status === 'CONFIRMED' ? 'CONFIRMED' : 'PENDING',
    byeConfirmed: Boolean(raw.byeConfirmed),
    confirmedAt: typeof raw.confirmedAt === 'string' ? raw.confirmedAt : null,
    confirmedBy: typeof raw.confirmedBy === 'string' ? raw.confirmedBy : null,
    updatedAt: convertTimestampToIso(raw.updatedAt) ?? undefined,
    updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : undefined,
    version: Number(raw.version ?? 1),
  };
}

function buildPublicSummaries(params: {
  season: SeasonData;
  teams: TeamData[];
  matches: MatchData[];
  draw: GroupADrawData;
  actorUid: string;
  prevVersions?: {
    overview?: number;
    field1?: number;
    field2?: number;
    standings?: number;
  };
}) {
  const standingsData = calculateStandings(params.teams, params.matches, params.draw);
  const progress = calculateCompetitionProgress(params.matches, params.draw);

  const physicalMatches = params.matches.filter((m) => m.type !== 'BYE');
  const liveMatches = physicalMatches.filter(
    (m) => m.status === 'LIVE' || m.status === 'HALFTIME' || m.status === 'PAUSED'
  );
  const finishedMatches = physicalMatches
    .filter((m) => m.finalized && m.status === 'FINISHED')
    .sort((a, b) => b.matchNumber - a.matchNumber);

  const pickFieldMatch = (field: 1 | 2) => {
    const fieldMatches = physicalMatches
      .filter((m) => m.field === field)
      .sort((a, b) => a.matchNumber - b.matchNumber);
    const live = fieldMatches.find(
      (m) => m.status === 'LIVE' || m.status === 'HALFTIME' || m.status === 'PAUSED'
    );
    const next = fieldMatches.find(
      (m) => m.status === 'SCHEDULED' || m.status === 'POSTPONED'
    );
    return {
      currentMatchId: live?.id ?? null,
      nextMatchId: next?.id ?? null,
    };
  };

  const f1 = pickFieldMatch(1);
  const f2 = pickFieldMatch(2);

  const leader = standingsData.overall[0] ?? null;
  const championTeamCode =
    params.season.tournamentStatus === 'COMPLETED' && leader ? leader.teamCode : null;

  const overview: Omit<PublicOverviewSummary, 'updatedAt'> & { updatedAt: unknown } = {
    kind: 'overview',
    tournamentStatus: params.season.tournamentStatus,
    progress,
    liveMatchIds: liveMatches.map((m) => m.id),
    latestFinishedIds: finishedMatches.slice(0, 6).map((m) => m.id),
    leaderTeamCode: leader && leader.played > 0 ? leader.teamCode : null,
    championTeamCode,
    updatedAt: serverTimestamp(),
    updatedBy: params.actorUid,
    version: (params.prevVersions?.overview ?? 0) + 1,
  };

  const field1: Omit<PublicFieldSummary, 'updatedAt'> & { updatedAt: unknown } = {
    kind: 'field1',
    field: 1,
    currentMatchId: f1.currentMatchId,
    nextMatchId: f1.nextMatchId,
    updatedAt: serverTimestamp(),
    updatedBy: params.actorUid,
    version: (params.prevVersions?.field1 ?? 0) + 1,
  };

  const field2: Omit<PublicFieldSummary, 'updatedAt'> & { updatedAt: unknown } = {
    kind: 'field2',
    field: 2,
    currentMatchId: f2.currentMatchId,
    nextMatchId: f2.nextMatchId,
    updatedAt: serverTimestamp(),
    updatedBy: params.actorUid,
    version: (params.prevVersions?.field2 ?? 0) + 1,
  };

  const standings: Omit<PublicStandingsSummary, 'updatedAt'> & { updatedAt: unknown } = {
    kind: 'standings',
    overall: standingsData.overall,
    groupA: standingsData.groupA,
    groupB: standingsData.groupB,
    updatedAt: serverTimestamp(),
    updatedBy: params.actorUid,
    version: (params.prevVersions?.standings ?? 0) + 1,
  };

  return { overview, field1, field2, standings };
}

/**
 * Idempotent tournament initialization executed by authenticated Admin.
 * Never overwrites existing official records, scores, or draw confirmations.
 */
export async function initializeTournamentDataIdempotent(actorUid: string): Promise<{
  createdCount: number;
  skippedCount: number;
}> {
  if (!db) throw new Error('ยังไม่ได้ตั้งค่าฐานข้อมูล Firebase');
  const database = db;

  let createdCount = 0;
  let skippedCount = 0;

  try {
    await runTransaction(database, async (tx) => {
      const seasonRef = doc(database, 'seasons', SEASON_ID);
      const drawRef = doc(database, 'seasons', SEASON_ID, 'draws', 'group-a');
      const overviewRef = doc(database, 'seasons', SEASON_ID, 'publicData', 'overview');
      const field1Ref = doc(database, 'seasons', SEASON_ID, 'publicData', 'field1');
      const field2Ref = doc(database, 'seasons', SEASON_ID, 'publicData', 'field2');
      const standingsRef = doc(database, 'seasons', SEASON_ID, 'publicData', 'standings');

      const [seasonSnap, drawSnap, overviewSnap, field1Snap, field2Snap, standingsSnap] =
        await Promise.all([
          tx.get(seasonRef),
          tx.get(drawRef),
          tx.get(overviewRef),
          tx.get(field1Ref),
          tx.get(field2Ref),
          tx.get(standingsRef),
        ]);

      const teamSnaps = await Promise.all(
        OFFICIAL_TEAMS.map((team) =>
          tx.get(doc(database, 'seasons', SEASON_ID, 'teams', String(team.code)))
        )
      );
      const matchSnaps = await Promise.all(
        OFFICIAL_FIXTURES.map((match) =>
          tx.get(doc(database, 'seasons', SEASON_ID, 'matches', match.id))
        )
      );

      if (!seasonSnap.exists()) {
        tx.set(seasonRef, {
          ...INITIAL_SEASON,
          updatedAt: serverTimestamp(),
          updatedBy: actorUid,
        });
        createdCount += 1;
      } else {
        skippedCount += 1;
      }

      teamSnaps.forEach((snap, idx) => {
        const team = OFFICIAL_TEAMS[idx];
        if (!snap.exists()) {
          tx.set(snap.ref, {
            ...team,
            updatedAt: serverTimestamp(),
            updatedBy: actorUid,
          });
          createdCount += 1;
        } else {
          skippedCount += 1;
        }
      });

      matchSnaps.forEach((snap, idx) => {
        const match = OFFICIAL_FIXTURES[idx];
        if (!snap.exists()) {
          tx.set(snap.ref, {
            ...match,
            updatedAt: serverTimestamp(),
            updatedBy: actorUid,
          });
          createdCount += 1;
        } else {
          skippedCount += 1;
        }
      });

      const initialDraw: GroupADrawData = {
        positionA: null,
        positionB: null,
        positionC: null,
        positionD: null,
        positionE: null,
        status: 'PENDING',
        byeConfirmed: false,
        confirmedAt: null,
        confirmedBy: null,
        version: 1,
      };

      if (!drawSnap.exists()) {
        tx.set(drawRef, {
          ...initialDraw,
          updatedAt: serverTimestamp(),
          updatedBy: actorUid,
        });
        createdCount += 1;
      } else {
        skippedCount += 1;
      }

      const activeSeason = seasonSnap.exists()
        ? normalizeSeasonDoc(seasonSnap.data() as Record<string, unknown>)
        : INITIAL_SEASON;
      const activeDraw = drawSnap.exists()
        ? normalizeDrawDoc(drawSnap.data() as Record<string, unknown>)
        : initialDraw;
      const activeMatches = matchSnaps.map((snap, idx) =>
        snap.exists()
          ? normalizeMatchDoc(snap.data() as Record<string, unknown>)
          : OFFICIAL_FIXTURES[idx]
      );

      const summaries = buildPublicSummaries({
        season: activeSeason,
        teams: OFFICIAL_TEAMS,
        matches: activeMatches,
        draw: activeDraw,
        actorUid,
      });

      if (!overviewSnap.exists()) {
        tx.set(overviewRef, summaries.overview);
        createdCount += 1;
      }
      if (!field1Snap.exists()) {
        tx.set(field1Ref, summaries.field1);
        createdCount += 1;
      }
      if (!field2Snap.exists()) {
        tx.set(field2Ref, summaries.field2);
        createdCount += 1;
      }
      if (!standingsSnap.exists()) {
        tx.set(standingsRef, summaries.standings);
        createdCount += 1;
      }
    });

    return { createdCount, skippedCount };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `seasons/${SEASON_ID}`);
  }
}

export async function updateMatchInTransaction(params: {
  matchId: string;
  expectedVersion: number;
  actorUid: string;
  updater: (current: MatchData) => Partial<MatchData>;
  recalculateStandings?: boolean;
}): Promise<void> {
  if (!db) throw new Error('ยังไม่ได้ตั้งค่าฐานข้อมูล Firebase');
  const database = db;
  const matchPath = `seasons/${SEASON_ID}/matches/${params.matchId}`;

  try {
    // Pre-fetch match IDs list if recalculation is needed (outside or inside tx)
    await runTransaction(database, async (tx) => {
      const seasonRef = doc(database, 'seasons', SEASON_ID);
      const matchRef = doc(database, 'seasons', SEASON_ID, 'matches', params.matchId);
      const drawRef = doc(database, 'seasons', SEASON_ID, 'draws', 'group-a');
      const fieldDocId = params.matchId.startsWith('B') ? 'field2' : 'field1';
      const fieldRef = doc(database, 'seasons', SEASON_ID, 'publicData', fieldDocId);
      const overviewRef = doc(database, 'seasons', SEASON_ID, 'publicData', 'overview');
      const standingsRef = doc(database, 'seasons', SEASON_ID, 'publicData', 'standings');

      const matchSnap = await tx.get(matchRef);
      if (!matchSnap.exists()) {
        throw new Error(`ไม่พบข้อมูลแมตช์ ${params.matchId}`);
      }

      const current = normalizeMatchDoc(matchSnap.data() as Record<string, unknown>);
      if (current.version !== params.expectedVersion) {
        throw new Error('VERSION_CONFLICT: ข้อมูลแมตช์ถูกแก้ไขโดยอุปกรณ์อื่นแล้ว กรุณาลองใหม่');
      }

      const patch = params.updater(current);
      const nextStatus = patch.status ?? current.status;
      if (nextStatus !== current.status) {
        const transition = validateMatchStatusTransition(current.status, nextStatus, current.type);
        if (!transition.valid) {
          throw new Error(transition.error || 'สถานะการแข่งขันไม่ถูกต้อง');
        }
      }

      const nextMatch: MatchData = {
        ...current,
        ...patch,
        version: current.version + 1,
        updatedBy: params.actorUid,
      };

      // Always keep score non-negative and consistent with pre-match penalty
      if (nextMatch.type !== 'BYE' && (nextMatch.status !== 'SCHEDULED' && nextMatch.status !== 'WAITING_DRAW' && nextMatch.status !== 'POSTPONED')) {
        const computed = calculateMatchScore({
          homeNormalGoals: nextMatch.homeNormalGoals,
          awayNormalGoals: nextMatch.awayNormalGoals,
          homeCode: nextMatch.homeTeamCode,
          awayCode: nextMatch.awayTeamCode,
          penaltyEligibleTeam: nextMatch.penaltyEligibleTeam,
          penaltyOutcome: nextMatch.penaltyOutcome,
        });
        nextMatch.homeScore = computed.homeScore;
        nextMatch.awayScore = computed.awayScore;
        nextMatch.penaltyGoal = computed.penaltyGoal;
      }

      if (params.recalculateStandings) {
        const [seasonSnap, drawSnap, overviewSnap, fieldSnap, standingsSnap, ...allMatchSnaps] =
          await Promise.all([
            tx.get(seasonRef),
            tx.get(drawRef),
            tx.get(overviewRef),
            tx.get(fieldRef),
            tx.get(standingsRef),
            ...OFFICIAL_FIXTURES.map((f) =>
              tx.get(doc(database, 'seasons', SEASON_ID, 'matches', f.id))
            ),
          ]);

        const season = seasonSnap.exists()
          ? normalizeSeasonDoc(seasonSnap.data() as Record<string, unknown>)
          : INITIAL_SEASON;
        const draw = drawSnap.exists()
          ? normalizeDrawDoc(drawSnap.data() as Record<string, unknown>)
          : {
              positionA: null,
              positionB: null,
              positionC: null,
              positionD: null,
              positionE: null,
              status: 'PENDING' as const,
              byeConfirmed: false,
              version: 1,
            };

        const allMatches = allMatchSnaps.map((snap, i) => {
          if (OFFICIAL_FIXTURES[i].id === params.matchId) return nextMatch;
          return snap.exists()
            ? normalizeMatchDoc(snap.data() as Record<string, unknown>)
            : OFFICIAL_FIXTURES[i];
        });

        const nextSeasonStatus =
          season.tournamentStatus === 'COMPLETED'
            ? 'COMPLETED'
            : allMatches.some((m) => m.status === 'LIVE' || m.finalized)
              ? 'IN_PROGRESS'
              : season.tournamentStatus;

        const summaries = buildPublicSummaries({
          season: { ...season, tournamentStatus: nextSeasonStatus },
          teams: OFFICIAL_TEAMS,
          matches: allMatches,
          draw,
          actorUid: params.actorUid,
          prevVersions: {
            overview: overviewSnap.exists() ? Number(overviewSnap.data().version ?? 0) : 0,
            field1: fieldSnap.exists() ? Number(fieldSnap.data().version ?? 0) : 0,
            field2: fieldSnap.exists() ? Number(fieldSnap.data().version ?? 0) : 0,
            standings: standingsSnap.exists() ? Number(standingsSnap.data().version ?? 0) : 0,
          },
        });

        tx.set(matchRef, { ...nextMatch, updatedAt: serverTimestamp() });
        tx.set(overviewRef, summaries.overview);
        tx.set(fieldRef, fieldDocId === 'field1' ? summaries.field1 : summaries.field2);
        tx.set(standingsRef, summaries.standings);
        if (nextSeasonStatus !== season.tournamentStatus) {
          tx.update(seasonRef, {
            tournamentStatus: nextSeasonStatus,
            version: season.version + 1,
            updatedAt: serverTimestamp(),
            updatedBy: params.actorUid,
          });
        }
      } else {
        // Lightweight update without touching other field's summary doc
        const [fieldSnap] = await Promise.all([tx.get(fieldRef)]);
        const prevFieldVersion = fieldSnap.exists() ? Number(fieldSnap.data().version ?? 0) : 0;

        tx.set(matchRef, { ...nextMatch, updatedAt: serverTimestamp() });
        tx.set(
          fieldRef,
          {
            kind: fieldDocId,
            field: fieldDocId === 'field1' ? 1 : 2,
            currentMatchId:
              nextMatch.status === 'LIVE' || nextMatch.status === 'HALFTIME' || nextMatch.status === 'PAUSED'
                ? nextMatch.id
                : fieldSnap.exists()
                  ? fieldSnap.data().currentMatchId ?? null
                  : null,
            nextMatchId: fieldSnap.exists() ? fieldSnap.data().nextMatchId ?? null : null,
            updatedAt: serverTimestamp(),
            updatedBy: params.actorUid,
            version: prevFieldVersion + 1,
          },
          { merge: true }
        );
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('VERSION_CONFLICT')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, matchPath);
  }
}

export async function saveGroupADrawTransaction(params: {
  positionA: number;
  positionB: number;
  positionC: number;
  positionD: number;
  positionE: number;
  actorUid: string;
}): Promise<void> {
  if (!db) throw new Error('ยังไม่ได้ตั้งค่าฐานข้อมูล Firebase');
  const database = db;

  const validation = validateGroupADraw(params);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  try {
    await runTransaction(database, async (tx) => {
      const seasonRef = doc(database, 'seasons', SEASON_ID);
      const drawRef = doc(database, 'seasons', SEASON_ID, 'draws', 'group-a');
      const overviewRef = doc(database, 'seasons', SEASON_ID, 'publicData', 'overview');
      const field1Ref = doc(database, 'seasons', SEASON_ID, 'publicData', 'field1');
      const standingsRef = doc(database, 'seasons', SEASON_ID, 'publicData', 'standings');

      const [seasonSnap, drawSnap, overviewSnap, field1Snap, standingsSnap, ...matchSnaps] =
        await Promise.all([
          tx.get(seasonRef),
          tx.get(drawRef),
          tx.get(overviewRef),
          tx.get(field1Ref),
          tx.get(standingsRef),
          ...OFFICIAL_FIXTURES.map((f) =>
            tx.get(doc(database, 'seasons', SEASON_ID, 'matches', f.id))
          ),
        ]);

      const currentMatches = matchSnaps.map((snap, i) =>
        snap.exists()
          ? normalizeMatchDoc(snap.data() as Record<string, unknown>)
          : OFFICIAL_FIXTURES[i]
      );

      const allowedCheck = canModifyGroupADraw(currentMatches);
      if (!allowedCheck.allowed) {
        throw new Error(allowedCheck.reason);
      }

      const prevDraw = drawSnap.exists()
        ? normalizeDrawDoc(drawSnap.data() as Record<string, unknown>)
        : {
            positionA: null,
            positionB: null,
            positionC: null,
            positionD: null,
            positionE: null,
            status: 'PENDING' as const,
            byeConfirmed: false,
            version: 0,
          };

      const nowIso = new Date().toISOString();
      const nextDraw: GroupADrawData = {
        positionA: params.positionA,
        positionB: params.positionB,
        positionC: params.positionC,
        positionD: params.positionD,
        positionE: params.positionE,
        status: 'CONFIRMED',
        byeConfirmed: prevDraw.byeConfirmed,
        confirmedAt: nowIso,
        confirmedBy: params.actorUid,
        updatedBy: params.actorUid,
        version: prevDraw.version + 1,
      };

      const updatedMatches = applyGroupADrawToMatches(currentMatches, nextDraw);
      const affectedIds = new Set(['A11', 'A12', 'A-BYE']);

      updatedMatches
        .filter((m) => affectedIds.has(m.id))
        .forEach((m) => {
          const ref = doc(database, 'seasons', SEASON_ID, 'matches', m.id);
          tx.set(ref, {
            ...m,
            version: m.version + 1,
            updatedAt: serverTimestamp(),
            updatedBy: params.actorUid,
          });
        });

      tx.set(drawRef, {
        ...nextDraw,
        updatedAt: serverTimestamp(),
      });

      const season = seasonSnap.exists()
        ? normalizeSeasonDoc(seasonSnap.data() as Record<string, unknown>)
        : INITIAL_SEASON;

      const summaries = buildPublicSummaries({
        season,
        teams: OFFICIAL_TEAMS,
        matches: updatedMatches,
        draw: nextDraw,
        actorUid: params.actorUid,
        prevVersions: {
          overview: overviewSnap.exists() ? Number(overviewSnap.data().version ?? 0) : 0,
          field1: field1Snap.exists() ? Number(field1Snap.data().version ?? 0) : 0,
          standings: standingsSnap.exists() ? Number(standingsSnap.data().version ?? 0) : 0,
        },
      });

      tx.set(overviewRef, summaries.overview);
      tx.set(field1Ref, summaries.field1);
      tx.set(standingsRef, summaries.standings);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `seasons/${SEASON_ID}/draws/group-a`);
  }
}

export async function confirmGroupAByeTransaction(actorUid: string): Promise<void> {
  if (!db) throw new Error('ยังไม่ได้ตั้งค่าฐานข้อมูล Firebase');
  const database = db;

  try {
    await runTransaction(database, async (tx) => {
      const seasonRef = doc(database, 'seasons', SEASON_ID);
      const drawRef = doc(database, 'seasons', SEASON_ID, 'draws', 'group-a');
      const byeRef = doc(database, 'seasons', SEASON_ID, 'matches', 'A-BYE');
      const overviewRef = doc(database, 'seasons', SEASON_ID, 'publicData', 'overview');
      const standingsRef = doc(database, 'seasons', SEASON_ID, 'publicData', 'standings');

      const [seasonSnap, drawSnap, byeSnap, overviewSnap, standingsSnap, ...matchSnaps] =
        await Promise.all([
          tx.get(seasonRef),
          tx.get(drawRef),
          tx.get(byeRef),
          tx.get(overviewRef),
          tx.get(standingsRef),
          ...OFFICIAL_FIXTURES.map((f) =>
            tx.get(doc(database, 'seasons', SEASON_ID, 'matches', f.id))
          ),
        ]);

      if (!drawSnap.exists()) {
        throw new Error('ยังไม่ได้บันทึกผลจับฉลากสาย A');
      }
      const draw = normalizeDrawDoc(drawSnap.data() as Record<string, unknown>);
      if (draw.status !== 'CONFIRMED' || !draw.positionE) {
        throw new Error('กรุณาบันทึกและยืนยันผลจับฉลากสาย A ก่อนยืนยันผลชนะบาย');
      }
      if (draw.byeConfirmed) {
        throw new Error('ผลชนะบายได้รับการยืนยันแล้ว (ให้คะแนน 3 แต้มได้เพียงครั้งเดียว)');
      }
      if (!byeSnap.exists()) {
        throw new Error('ไม่พบรายการ A-BYE ในฐานข้อมูล');
      }

      const byeMatch = normalizeMatchDoc(byeSnap.data() as Record<string, unknown>);
      const nowIso = new Date().toISOString();

      const updatedBye: MatchData = {
        ...byeMatch,
        homeTeamCode: draw.positionE,
        awayTeamCode: null,
        status: 'BYE_CONFIRMED',
        finalized: true,
        finalizedAt: nowIso,
        homeScore: null,
        awayScore: null,
        version: byeMatch.version + 1,
        updatedBy: actorUid,
      };

      const nextDraw: GroupADrawData = {
        ...draw,
        byeConfirmed: true,
        updatedBy: actorUid,
        version: draw.version + 1,
      };

      const allMatches = matchSnaps.map((snap, i) => {
        if (OFFICIAL_FIXTURES[i].id === 'A-BYE') return updatedBye;
        return snap.exists()
          ? normalizeMatchDoc(snap.data() as Record<string, unknown>)
          : OFFICIAL_FIXTURES[i];
      });

      const season = seasonSnap.exists()
        ? normalizeSeasonDoc(seasonSnap.data() as Record<string, unknown>)
        : INITIAL_SEASON;

      const summaries = buildPublicSummaries({
        season,
        teams: OFFICIAL_TEAMS,
        matches: allMatches,
        draw: nextDraw,
        actorUid,
        prevVersions: {
          overview: overviewSnap.exists() ? Number(overviewSnap.data().version ?? 0) : 0,
          standings: standingsSnap.exists() ? Number(standingsSnap.data().version ?? 0) : 0,
        },
      });

      tx.set(byeRef, { ...updatedBye, updatedAt: serverTimestamp() });
      tx.set(drawRef, { ...nextDraw, updatedAt: serverTimestamp() });
      tx.set(overviewRef, summaries.overview);
      tx.set(standingsRef, summaries.standings);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `seasons/${SEASON_ID}/matches/A-BYE`);
  }
}

export async function updateTournamentSettingsTransaction(params: {
  actorUid: string;
  matchDurationMinutes: number;
  notes: string;
}): Promise<void> {
  if (!db) throw new Error('ยังไม่ได้ตั้งค่าฐานข้อมูล Firebase');
  const database = db;

  try {
    await runTransaction(database, async (tx) => {
      const seasonRef = doc(database, 'seasons', SEASON_ID);
      const snap = await tx.get(seasonRef);
      if (!snap.exists()) {
        throw new Error('ยังไม่ได้เริ่มต้นข้อมูลฤดูกาล 2026');
      }
      const season = normalizeSeasonDoc(snap.data() as Record<string, unknown>);
      tx.set(seasonRef, {
        ...season,
        matchDurationMinutes: params.matchDurationMinutes,
        notes: params.notes,
        version: season.version + 1,
        updatedAt: serverTimestamp(),
        updatedBy: params.actorUid,
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `seasons/${SEASON_ID}`);
  }
}

export async function completeTournamentTransaction(params: {
  actorUid: string;
  reopen?: boolean;
}): Promise<void> {
  if (!db) throw new Error('ยังไม่ได้ตั้งค่าฐานข้อมูล Firebase');
  const database = db;

  try {
    await runTransaction(database, async (tx) => {
      const seasonRef = doc(database, 'seasons', SEASON_ID);
      const drawRef = doc(database, 'seasons', SEASON_ID, 'draws', 'group-a');
      const overviewRef = doc(database, 'seasons', SEASON_ID, 'publicData', 'overview');
      const standingsRef = doc(database, 'seasons', SEASON_ID, 'publicData', 'standings');

      const [seasonSnap, drawSnap, overviewSnap, standingsSnap, ...matchSnaps] =
        await Promise.all([
          tx.get(seasonRef),
          tx.get(drawRef),
          tx.get(overviewRef),
          tx.get(standingsRef),
          ...OFFICIAL_FIXTURES.map((f) =>
            tx.get(doc(database, 'seasons', SEASON_ID, 'matches', f.id))
          ),
        ]);

      if (!seasonSnap.exists()) {
        throw new Error('ยังไม่ได้เริ่มต้นข้อมูลฤดูกาล 2026');
      }

      const season = normalizeSeasonDoc(seasonSnap.data() as Record<string, unknown>);
      const draw = drawSnap.exists()
        ? normalizeDrawDoc(drawSnap.data() as Record<string, unknown>)
        : null;
      const allMatches = matchSnaps.map((snap, i) =>
        snap.exists()
          ? normalizeMatchDoc(snap.data() as Record<string, unknown>)
          : OFFICIAL_FIXTURES[i]
      );

      const standingsData = calculateStandings(OFFICIAL_TEAMS, allMatches, draw);

      if (!params.reopen) {
        const completion = isTournamentComplete(allMatches, draw, standingsData.overall, season);
        if (!completion.ready) {
          throw new Error(`ยังไม่สามารถปิดการแข่งขันได้: ${completion.reasons.join(' / ')}`);
        }
      }

      const nextSeason: SeasonData = {
        ...season,
        tournamentStatus: params.reopen ? 'IN_PROGRESS' : 'COMPLETED',
        completedAt: params.reopen ? null : new Date().toISOString(),
        completedBy: params.reopen ? null : params.actorUid,
        version: season.version + 1,
        updatedBy: params.actorUid,
      };

      const summaries = buildPublicSummaries({
        season: nextSeason,
        teams: OFFICIAL_TEAMS,
        matches: allMatches,
        draw: draw ?? {
          positionA: null,
          positionB: null,
          positionC: null,
          positionD: null,
          positionE: null,
          status: 'PENDING',
          byeConfirmed: false,
          version: 1,
        },
        actorUid: params.actorUid,
        prevVersions: {
          overview: overviewSnap.exists() ? Number(overviewSnap.data().version ?? 0) : 0,
          standings: standingsSnap.exists() ? Number(standingsSnap.data().version ?? 0) : 0,
        },
      });

      tx.set(seasonRef, { ...nextSeason, updatedAt: serverTimestamp() });
      tx.set(overviewRef, summaries.overview);
      tx.set(standingsRef, summaries.standings);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `seasons/${SEASON_ID}`);
  }
}

export async function checkSeasonSeeded(): Promise<boolean> {
  if (!db) return false;
  try {
    const snap = await getDoc(doc(db, 'seasons', SEASON_ID));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchAllCompetitionSnapshot() {
  if (!db) return null;
  const [seasonSnap, drawSnap, matchesSnap] = await Promise.all([
    getDoc(doc(db, 'seasons', SEASON_ID)),
    getDoc(doc(db, 'seasons', SEASON_ID, 'draws', 'group-a')),
    getDocs(collection(db, 'seasons', SEASON_ID, 'matches')),
  ]);
  return {
    season: seasonSnap.exists() ? normalizeSeasonDoc(seasonSnap.data() as Record<string, unknown>) : null,
    draw: drawSnap.exists() ? normalizeDrawDoc(drawSnap.data() as Record<string, unknown>) : null,
    matches: matchesSnap.docs.map((d) => normalizeMatchDoc(d.data() as Record<string, unknown>)),
  };
}
