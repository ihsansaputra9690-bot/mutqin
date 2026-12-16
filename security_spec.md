# Security Specification — Mutqin Firestore Rules

## 1. Data Invariants
1. **Default Deny**: All paths not explicitly matched are denied for reads and writes.
2. **Owner Isolation**: Every document under `/users/{userId}` (workspace state, private PII, and session logs) can only be read, created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId`.
3. **Master Gate**: Subcollections `/users/{userId}/private/{docId}` and `/users/{userId}/logs/{logId}` require the parent `/users/{userId}` document to exist (using `exists(...)`) and belong to `request.auth.uid` on writes (or atomically created in the same batch via `existsAfter(...)`).
4. **PII Isolation**: User email, displayName, and photoURL live exclusively in `/users/{userId}/private/info`, never in public or listable collections.
5. **Immutable Ownership & Timestamps**: `uid` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
6. **Bounded Arrays & Strict Schemas**: `memorizedSurahIds` is capped at `<= 114` integers, `memorizedJuzIds` is capped at `<= 30` integers, all string fields have strict `.size()` caps and regex patterns, and no ghost/extra fields are allowed (`hasOnly` + `affectedKeys().hasOnly()`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: `uid == null` reading `/users/userA`.
2. **Unverified Email Write**: `email_verified == false` creating `/users/userA`.
3. **Cross-User Spoof**: User B (`uid == 'userB'`) writing `/users/userA` with `uid: 'userB'`.
4. **Ghost Field Injection (Shadow Update)**: User A writing `/users/userA` with `{ ..., isAdmin: true }`.
5. **Oversized Path ID**: Creating `/users/userA/logs/<200-char-id>` or invalid chars (`../evil`).
6. **Oversized Array Exhaustion**: Writing `memorizedSurahIds` with 200 items (`> 114`).
7. **Type Poisoning in Array**: Writing `memorizedSurahIds: ["1", "2"]` (strings instead of ints).
8. **Client-Spoofed Timestamp**: Writing `createdAt` or `updatedAt` in the past instead of `request.time`.
9. **Immutable Field Mutation**: Updating `createdAt` or `uid` on `/users/userA` or `/users/userA/logs/log1`.
10. **Invalid Enum / Value Range**: Writing `SessionLog` with `type: "invalid"` or `surahId: 999` or `pagesCount: -5`.
11. **Oversized String Notes**: Writing `SessionLog` with `notes` of 1000 characters (`> 300`).
12. **Cross-User Collection Scraping (`list`)**: User B listing `/users/userA/logs`.
