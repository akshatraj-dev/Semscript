# SemScript Cloud Firestore Security Specification

## 1. Data Invariants
1. **User Isolation & Verified Identity**: Only signed-in users with `request.auth.token.email_verified == true` can read or mutate their own `/users/{userId}` document or `/users/{userId}/papers/{paperId}` subcollection.
2. **Master Gate (Relational Sync)**: An exam paper document under `/users/{userId}/papers/{paperId}` can only be created, read (`get`), updated, or deleted while the parent `/users/{userId}` workspace document exists (`exists()` / `get()`).
3. **Strict Schema & Zero Shadow Fields**: Every create must match exact `hasAll` and `hasOnly` allowlists, enforce `.size()` bounds on every string and list, verify enum values (`undergraduate | honors | applied`), and enforce ID regex `^[a-zA-Z0-9_\-]+$`.
4. **Immutable Ownership & Temporal Integrity**: `ownerId`, `id`, and `createdAt` are immutable after creation; `createdAt` (on create) and `updatedAt` (on create/update) must strictly equal `request.time`.
5. **Action-Based Updates**: Paper updates are restricted strictly to the `updateChecks` action (`affectedKeys().hasOnly(['checkedCriterionIds', 'updatedAt'])`) wrapped by `isValidExamPaper(incoming())`.
6. **Secure List Queries**: `allow list` on `/users/{userId}/papers/{paperId}` evaluates `resource.data.ownerId == request.auth.uid` directly with zero `get()` or `exists()` lookups.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Missing `request.auth` attempting to read `/users/alice/papers/p1`.
2. **Unverified Email Spoof**: Authenticated user with `email_verified: false` attempting to create `/users/alice`.
3. **Cross-User Identity Spoofing (Owner Mismatch)**: User `bob` attempting to create `/users/alice/papers/p1` with `ownerId: 'alice'` or `/users/bob/papers/p1` with `ownerId: 'alice'`.
4. **Orphaned Paper Creation (Master Gate Bypass)**: User `alice` creating `/users/alice/papers/p1` before parent `/users/alice` document exists.
5. **Shadow / Ghost Field Injection**: Creating a paper with an extra unallowed key `isAdmin: true` or `isVerified: true`.
6. **ID Poisoning Attack**: Targeting a document ID exceeding 80/128 chars or containing invalid characters (`../admin`, `paper;drop`).
7. **Oversized String / Denial-of-Wallet Payload**: Creating a paper with `courseTitle` > 180 chars or `sourceExcerpt` > 1000 chars.
8. **Unbounded Array Exhaustion**: Submitting `checkedCriterionIds` with > 200 entries or `questions` with > 15 items or 0 items.
9. **Client Timestamp Tampering**: Submitting a forged `createdAt` or `updatedAt` that does not equal `request.time`.
10. **Immutable Field Tampering on Update**: Attempting to alter `ownerId`, `createdAt`, or `courseTitle` during an `update` call.
11. **Value Poisoning on Allowed Update Key**: Attempting to update `checkedCriterionIds` with a non-list value (e.g. a string or boolean) or non-string first element.
12. **Cross-User List / Query Scraping**: User `bob` issuing a `list` query against `/users/alice/papers` or a document whose `resource.data.ownerId != request.auth.uid`.
