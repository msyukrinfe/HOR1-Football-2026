import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import {
  INITIAL_SEASON,
  OFFICIAL_FIXTURES,
  OFFICIAL_TEAMS,
  SEASON_ID,
} from '../lib/competition/constants';
import {
  calculateCompetitionProgress,
  calculateStandings,
  isTournamentComplete,
} from '../lib/competition/engine';
import {
  firebaseConfigError,
  getConfiguredFirestore,
  isFirebaseConfigured,
  testFirestoreConnection,
} from '../lib/firebase/config';
import { toThaiFirebaseError } from '../lib/firebase/errors';
import {
  normalizeDrawDoc,
  normalizeMatchDoc,
  normalizeSeasonDoc,
} from '../lib/firebase/service';
import type {
  CompetitionProgress,
  GroupADrawData,
  MatchData,
  SeasonData,
  StandingRow,
  TeamData,
} from '../lib/types/competition';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const FOOTBALL_CACHE_KEY = 'hor1_2026_public_cache_v1';

export function clearFootballLocalCache(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(FOOTBALL_CACHE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

interface CachedCompetitionPayload {
  season: SeasonData;
  matches: MatchData[];
  draw: GroupADrawData | null;
  cachedAt: string;
}

interface CompetitionContextValue {
  season: SeasonData;
  teams: TeamData[];
  matches: MatchData[];
  draw: GroupADrawData | null;
  standings: {
    overall: StandingRow[];
    groupA: StandingRow[];
    groupB: StandingRow[];
  };
  progress: CompetitionProgress;
  completion: {
    ready: boolean;
    completed: boolean;
    reasons: string[];
  };
  loading: boolean;
  isSeeded: boolean;
  firebaseReady: boolean;
  isOnline: boolean;
  usingCachedData: boolean;
  lastSyncedAt: string | null;
  error: string | null;
}

const CompetitionContext = createContext<CompetitionContextValue | null>(null);

function loadCachedSnapshot(): CachedCompetitionPayload | null {
  try {
    const raw = localStorage.getItem(FOOTBALL_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CachedCompetitionPayload;
  } catch {
    return null;
  }
}

function saveCachedSnapshot(payload: CachedCompetitionPayload) {
  try {
    localStorage.setItem(FOOTBALL_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export const CompetitionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isOnline = useOnlineStatus();
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [isSeeded, setIsSeeded] = useState<boolean>(false);
  const [season, setSeason] = useState<SeasonData>(INITIAL_SEASON);
  const [teams, setTeams] = useState<TeamData[]>(OFFICIAL_TEAMS);
  const [matches, setMatches] = useState<MatchData[]>(OFFICIAL_FIXTURES);
  const [draw, setDraw] = useState<GroupADrawData | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [usingCachedData, setUsingCachedData] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(firebaseConfigError);

  useEffect(() => {
    // Hydrate offline fallback immediately if available
    const cached = loadCachedSnapshot();
    if (cached && !navigator.onLine) {
      setSeason(cached.season);
      setMatches(cached.matches);
      setDraw(cached.draw);
      setLastSyncedAt(cached.cachedAt);
      setUsingCachedData(true);
    }

    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }

    testFirestoreConnection().then((res) => {
      if (!res.ok && res.error) {
        setError(toThaiFirebaseError(res.error));
      }
    });

    const database = getConfiguredFirestore();
    const seasonRef = doc(database, 'seasons', SEASON_ID);
    const matchesCol = collection(database, 'seasons', SEASON_ID, 'matches');
    const drawRef = doc(database, 'seasons', SEASON_ID, 'draws', 'group-a');
    const teamsCol = collection(database, 'seasons', SEASON_ID, 'teams');

    let seasonResolved = false;
    let matchesResolved = false;
    const maybeDone = () => {
      if (seasonResolved && matchesResolved) {
        setLoading(false);
      }
    };

    const unsubSeason = onSnapshot(
      seasonRef,
      (snap) => {
        seasonResolved = true;
        if (snap.exists()) {
          setIsSeeded(true);
          setSeason(normalizeSeasonDoc(snap.data() as Record<string, unknown>));
          setUsingCachedData(false);
          setLastSyncedAt(new Date().toISOString());
          setError(null);
        } else {
          setIsSeeded(false);
        }
        maybeDone();
      },
      (err) => {
        seasonResolved = true;
        setError(toThaiFirebaseError(err));
        maybeDone();
      }
    );

    const unsubMatches = onSnapshot(
      matchesCol,
      (snap) => {
        matchesResolved = true;
        if (!snap.empty) {
          const list = snap.docs
            .map((d) => normalizeMatchDoc(d.data() as Record<string, unknown>))
            .sort((a, b) => a.matchNumber - b.matchNumber);
          setMatches(list);
          setIsSeeded(true);
          setUsingCachedData(false);
          setLastSyncedAt(new Date().toISOString());
          setError(null);
        }
        maybeDone();
      },
      (err) => {
        matchesResolved = true;
        setError(toThaiFirebaseError(err));
        maybeDone();
      }
    );

    const unsubDraw = onSnapshot(
      drawRef,
      (snap) => {
        if (snap.exists()) {
          setDraw(normalizeDrawDoc(snap.data() as Record<string, unknown>));
        } else {
          setDraw(null);
        }
      },
      (err) => {
        console.warn('Draw listener error:', err);
      }
    );

    const unsubTeams = onSnapshot(
      teamsCol,
      (snap) => {
        if (!snap.empty) {
          const loaded = snap.docs
            .map((d) => d.data() as TeamData)
            .filter((t) => t.active && t.code !== 38)
            .sort((a, b) => a.code - b.code);
          if (loaded.length === 11) {
            setTeams(loaded);
          }
        }
      },
      (err) => {
        console.warn('Teams listener error:', err);
      }
    );

    return () => {
      unsubSeason();
      unsubMatches();
      unsubDraw();
      unsubTeams();
    };
  }, []);

  // Persist last known public snapshot for offline resilience
  useEffect(() => {
    if (isSeeded && isOnline) {
      saveCachedSnapshot({
        season,
        matches,
        draw,
        cachedAt: new Date().toISOString(),
      });
    }
  }, [season, matches, draw, isSeeded, isOnline]);

  useEffect(() => {
    if (!isOnline) {
      setUsingCachedData(true);
    }
  }, [isOnline]);

  const standings = useMemo(
    () => calculateStandings(teams, matches, draw),
    [teams, matches, draw]
  );

  const progress = useMemo(
    () => calculateCompetitionProgress(matches, draw),
    [matches, draw]
  );

  const completion = useMemo(
    () => isTournamentComplete(matches, draw, standings.overall, season),
    [matches, draw, standings.overall, season]
  );

  return (
    <CompetitionContext.Provider
      value={{
        season,
        teams,
        matches,
        draw,
        standings,
        progress,
        completion,
        loading,
        isSeeded,
        firebaseReady: isFirebaseConfigured,
        isOnline,
        usingCachedData,
        lastSyncedAt,
        error,
      }}
    >
      {children}
    </CompetitionContext.Provider>
  );
};

export function useCompetition() {
  const ctx = useContext(CompetitionContext);
  if (!ctx) {
    throw new Error('useCompetition must be used inside CompetitionProvider');
  }
  return ctx;
}
