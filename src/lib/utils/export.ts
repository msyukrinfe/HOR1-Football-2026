import type { GroupADrawData, MatchData, SeasonData, StandingRow } from '../types/competition';
import { MATCH_STATUS_LABELS, PENALTY_OUTCOME_LABELS } from '../competition/constants';
import { formatKickoffTime } from './format';

function sanitizeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function exportFixturesCsv(matches: MatchData[], filename = 'hor1-2026-fixtures.csv') {
  const headers = [
    'รหัสแมตช์',
    'สาย',
    'สนาม',
    'รอบ',
    'เวลาแข่งขัน',
    'ทีมเหย้า',
    'ทีมเยือน',
    'ประตูเหย้า',
    'ประตูเยือน',
    'สิทธิ์จุดโทษก่อนเกม',
    'ผลจุดโทษก่อนเกม',
    'สถานะ',
    'ยืนยันผลแล้ว',
  ];

  const rows = [...matches]
    .sort((a, b) => a.matchNumber - b.matchNumber)
    .map((m) => [
      m.id,
      `สาย ${m.group}`,
      `สนาม ${m.field}`,
      m.session === 'MORNING' ? 'เช้า' : 'บ่าย',
      m.type === 'BYE' ? 'ชนะบาย' : formatKickoffTime(m.scheduledKickoff),
      m.homeTeamCode ? `รหัส ${m.homeTeamCode}` : 'รอจับฉลาก',
      m.type === 'BYE' ? 'BYE' : m.awayTeamCode ? `รหัส ${m.awayTeamCode}` : 'รอจับฉลาก',
      m.homeScore ?? '-',
      m.type === 'BYE' ? '-' : (m.awayScore ?? '-'),
      m.penaltyEligibleTeam ? `รหัส ${m.penaltyEligibleTeam}` : '-',
      PENALTY_OUTCOME_LABELS[m.penaltyOutcome],
      MATCH_STATUS_LABELS[m.status],
      m.finalized ? 'ใช่' : 'ยัง',
    ]);

  const csv =
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map(sanitizeCsvCell).join(',')).join('\r\n');
  downloadFile(csv, filename, 'text/csv;charset=utf-8;');
}

export function exportStandingsCsv(
  rows: StandingRow[],
  mode: 'overall' | 'groupA' | 'groupB',
  filename: string
) {
  const headers = [
    'อันดับ',
    'รหัสทีม',
    'สาย',
    'แข่ง(รวมบาย)',
    'แข่งจริง',
    'ชนะ',
    'เสมอ',
    'แพ้',
    'ได้',
    'เสีย',
    'ต่าง',
    'คะแนน',
    'สถานะบาย',
  ];

  const dataRows = rows.map((r) => [
    mode === 'overall' ? r.overallRank : r.groupRank,
    `รหัส ${r.teamCode}`,
    `สาย ${r.group}`,
    r.played,
    r.actualMatchesPlayed,
    r.wins,
    r.draws,
    r.losses,
    r.goalsFor,
    r.goalsAgainst,
    r.goalDifference,
    r.points,
    r.hasConfirmedBye ? 'ชนะบาย (+3)' : '-',
  ]);

  const csv =
    '\uFEFF' +
    [headers, ...dataRows].map((row) => row.map(sanitizeCsvCell).join(',')).join('\r\n');
  downloadFile(csv, filename, 'text/csv;charset=utf-8;');
}

export function exportTournamentJson(payload: {
  season: SeasonData | null;
  draw: GroupADrawData | null;
  matches: MatchData[];
  standings: {
    overall: StandingRow[];
    groupA: StandingRow[];
    groupB: StandingRow[];
  };
}) {
  const json = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      ...payload,
    },
    null,
    2
  );
  downloadFile(json, 'hor1-2026-tournament-backup.json', 'application/json;charset=utf-8;');
}
