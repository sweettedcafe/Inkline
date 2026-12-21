# Inkline Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership Isolation (RA 10173 PII Protection):** Every profile, book, highlight, and collection document lives under `/users/{userId}` and can only be read, listed, created, updated, or deleted by `request.auth.uid == userId`.
2. **Verified Accounts Only for Writes:** All Firestore write operations require `request.auth.token.email_verified == true`.
3. **Immutable Ownership & Timestamps:** `userId` and `createdAt` cannot change after creation; `createdAt` must equal `request.time` on create and `updatedAt` must equal `request.time` on create/update.
4. **Bounded Volumetric Limits:** Every string has strict `.size()` bounds matching `firebase-blueprint.json`, IDs match `^[a-zA-Z0-9_\-]+$` (≤ 128 chars), and `collectionIds` on highlights is bounded to `<= 10` elements with first-element string validation when non-empty.
5. **No Shadow Fields:** Create blocks enforce both `hasAll` and `hasOnly`. Update blocks use named action branches with `affectedKeys().hasOnly(...)` and always invoke `isValid[Entity](incoming())`.
6. **Parent Integrity:** No cross-user references are allowed; list rules enforce `resource.data.userId == request.auth.uid`.

## 2. The Dirty Dozen Payloads (Expected: PERMISSION_DENIED)
1. **Cross-user profile read:** User A attempts `get /users/userB`.
2. **Email unverified write:** User A (`email_verified: false`) attempts `create /users/userA`.
3. **Owner spoofing on create:** User A creates `/users/userA/highlights/h1` with `userId: "userB"`.
4. **Shadow field injection:** User A creates `/users/userA/collections/c1` with extra field `isAdmin: true`.
5. **ID poisoning:** User A creates `/users/userA/books/${'a'.repeat(200)}` (exceeds 128 chars).
6. **Invalid ID characters:** User A creates `/users/userA/collections/bad id$!` violating regex.
7. **Oversized quote payload:** User A writes `quoteText` of 2,500 chars (> 2,000 max).
8. **Unbounded collection array:** User A updates highlight with 11 items in `collectionIds` (> 10 max).
9. **Array type poisoning:** User A sets `collectionIds: [12345]`.
10. **Immutable timestamp tampering:** User A updates `createdAt` on an existing book.
11. **Client-forged updatedAt:** User A creates a collection with `updatedAt: new Date("2020-01-01")` instead of `serverTimestamp()`.
12. **Cross-user list query:** User A attempts `list /users/userB/highlights`.
