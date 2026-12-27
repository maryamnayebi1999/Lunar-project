# LUNAR Firestore Security Specification

## Data Invariants
1. **Strict Owner Isolation (PII Safe)**: Only the authenticated, email-verified user whose `request.auth.uid == userId` may read or write `/users/{userId}` or `/users/{userId}/planner/{bucketKey}`.
2. **Master Gate Parent Relation**: A planner bucket under `/users/{userId}/planner/{bucketKey}` may only be created or updated when the parent `/users/{userId}` profile document exists and belongs to `request.auth.uid`.
3. **Immutable Ownership & Timestamps**: `ownerId`, `bucket`, and `createdAt` cannot change after creation; `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.
4. **Strict Bucket Allowlist & Key Integrity**: Only the 14 known planner bucket keys are accepted, `data.bucket == bucketKey`, and no undeclared shadow fields are permitted.
5. **Bounded Native Maps**: `data` must be a native Firestore `map` with `size() <= 40` (no JSON-stringified blobs).

## Dirty Dozen Adversarial Payloads (all MUST return PERMISSION_DENIED)
1. Unauthenticated read of `/users/alice/planner/tasks`.
2. Authenticated user `bob` attempting `get` on `/users/alice` (PII leak).
3. Authenticated user `bob` attempting `list` on `/users/alice/planner`.
4. Unverified email (`email_verified: false`) attempting `create` on `/users/alice`.
5. Spoofed `ownerId` (`ownerId: "bob"` written into `/users/alice/planner/tasks`).
6. Shadow field injection (`isAdmin: true` added to `/users/alice`).
7. Shadow field injection (`role: "admin"` added to `/users/alice/planner/tasks`).
8. Invalid bucket key (`bucketKey: "secrets"`, or `bucket: "books"` written to `/users/alice/planner/tasks`).
9. Poisoned ID (`userId` containing spaces or >128 chars).
10. Client-forged timestamp (`updatedAt: "2020-01-01"` instead of `request.time`).
11. Mutating immutable field on update (`ownerId` or `createdAt` changed).
12. Wrong type for `data` (`data: "{}"` string instead of native `map`).
