# Security Specification — HOR 1 Football Live Score 2026

## 1. Data Invariants

1. **Single-Admin Write Authority**: Only the explicitly configured Firebase Authentication `ADMIN_UID` may create, update, or delete documents in `seasons/{seasonId}` and its subcollections (`teams`, `matches`, `draws`, `publicData`).
2. **Public Read-Only Competition Access**: Unauthenticated viewers and non-admin authenticated users may only read (`get`, `list`) explicit competition documents (`seasons`, `teams`, `matches`, `draws`, `publicData`). All other collections and paths are denied by default.
3. **Team 38 Exclusion**: Team code `38` is never valid in `teams`, `matches`, or `draws/group-a`. Only the 11 official participating codes (`37, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48`) are permitted.
4. **Group A Draw Integrity**: Only Group A teams (`37, 39, 40, 41, 42`) may be assigned to positions `A..E`. All 5 positions must be distinct when `status == 'CONFIRMED'`.
5. **Score & Penalty Bounds**: Match goals (`homeNormalGoals`, `awayNormalGoals`, `homeScore`, `awayScore`) must be non-negative integers (`0..99`). Pre-match `penaltyGoal` must be `0` or `1`.
6. **Temporal & Actor Integrity**: Every admin write must stamp `updatedAt == request.time` and `updatedBy == request.auth.uid`.
7. **No Secrets or Passwords in Firestore**: Passwords and credentials are never stored in Firestore; Firebase Authentication Email/Password handles all credential verification.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)

1. Unauthenticated client attempts `setDoc` on `seasons/2026/matches/A01` with `homeScore: 5`.
2. Arbitrary signed-in non-admin user (UID != `ADMIN_UID`) attempts `updateDoc` on `seasons/2026/matches/A01`.
3. Non-admin user attempts `setDoc` on `adminUsers/{uid}` or `admins/{uid}` to escalate privileges.
4. Anonymous user attempts `deleteDoc` on `seasons/2026/publicData/standings`.
5. Client attempts to write to an unspecified collection `/secrets/passwords`.
6. Admin attempts to write negative goals (`homeNormalGoals: -1`) on `A01`.
7. Admin attempts to assign `penaltyGoal: 3` (exceeds max 1 pre-match penalty goal).
8. Admin attempts to create team `38` under `seasons/2026/teams/38`.
9. Admin attempts to assign Group B team `43` into `seasons/2026/draws/group-a` `positionA`.
10. Admin attempts a shadow field injection (`hackedFlag: true`) on `seasons/2026/matches/A01`.
11. Admin attempts to spoof `updatedBy` to another UID on `update`.
12. Client attempts to forge `updatedAt` with a past timestamp instead of server `request.time`.
