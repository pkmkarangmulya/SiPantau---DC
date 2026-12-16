# Firestore Security Specification (Phase 0)

## 1. Data Invariants

1. **Identity, Ownership & No Self-Escalation**:
   - All authenticated writes and PII reads require `request.auth != null`.
   - Regular users cannot create or update `/users/{userId}` with `role == 'dinkes'` or modify `/admins/{userId}` or `/officer_accounts/{accountId}`.
   - Only bootstrapped Dinkes administrators or existing `/admins/{uid}` documents hold `isAdmin()`.
   - Non-admin users can only read, modify, and delete case records (`cases` / `public_cases`) they reported (`reportedByUserId == request.auth.uid`), or read/monitor cases explicitly assigned to their non-empty `puskesmasId` (`puskesmasId != ''`). Unassigned users (`puskesmasId == ''`) can strictly access only their own `reportedByUserId == request.auth.uid` records.
2. **PII Isolation & Username Privacy**:
   - User PII (`email`, `nip`, `phone`) is isolated in `/users/{userId}/private/{docId}` and readable/writable only by `isOwner(userId)` or `isAdmin()`. Officer directory `/officer_accounts` is `isAdmin()` only; `/account_invites/{inviteId}` `get` is strictly `isAdmin()` or matching `request.auth.token.email`.
   - `/usernames/{usernameLower}` `get` requires authentication and restricts reads to the reservation owner (`existing().uid == request.auth.uid`) or `isAdmin()`.
   - Patient PII in `/cases/{caseId}` (`nik`, `namaPasien`, `alamat`, `rtRw`, PE contacts) is readable/listable ONLY by `isAdmin()`, the case reporter (`reportedByUserId == request.auth.uid`), or verified Puskesmas/RS officers with a non-empty matching `puskesmasId` (`faskesPerawatId` / `puskesmasId`). Mutable `unitName` string matching is strictly prohibited.
   - Public Beranda reads de-identified summaries from `/public_cases/{caseId}` (zero PII fields), `/app_settings/global`, `/portal_logos`, `/media_items`, `/kabupaten_kota`, `/wilayah_kecamatan`, `/wilayah_kelurahan`, `/puskesmas`, and `/sync_manifest/state`, with `allow list` strictly bounded via `request.query.limit <= MAX`.
3. **Referential, Ownership & Temporal Integrity**:
   - On `/cases/{caseId}` and `/public_cases/{caseId}` create, `reportedByUserId == request.auth.uid`, `createdAt == request.time`, `updatedAt == request.time`, and referenced `/puskesmas/{puskesmasId}` must exist.
   - On non-admin `/puskesmas/{puskesmasId}` create (`facilityType == 'rs_klinik'`), `ownerId == request.auth.uid` is required and immutable.
   - Non-admin case updates are locked once `verificationStatus == 'Terverifikasi'` (Terminal State Locking) and cannot mutate `reportedByUserId`, `createdAt`, `puskesmasId`, or escalate `verificationStatus` to `'Terverifikasi'`.
4. **Action-Based Updates & Strict Keys**:
   - Every `create` enforces `keys().hasAll(...) && keys().hasOnly(...)`.
   - Every `update` wraps `isValid[Entity](incoming())` and checks `incoming().diff(existing()).affectedKeys().hasOnly(...)`.
5. **Bounded Payloads & Path ID Hardening**:
   - All path IDs (`userId`, `caseId`, `puskesmasId`, etc.) enforce `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, `<= 128` chars) on single-document operations (`get`, `create`, `update`, `delete`).
   - Every string enforces `.size()` bounds; arrays in `pe.tindakLanjut` are bounded (`<= 4`) with `hasOnly(...)`.

## 2. The "Dirty Dozen+" Adversarial Payloads (Must Return `PERMISSION_DENIED`)

1. **Unauthenticated Case Read**: Unauthenticated client calls `getDoc(doc(db, 'cases', 'case-1'))` -> DENIED.
2. **Unverified Admin Email Spoof Write**: Signed-in user with `email_verified: false` matching admin email creates `/app_settings/global` -> DENIED.
3. **Self-Role Escalation**: Non-admin user creates `/users/{uid}` with `role: 'dinkes'` -> DENIED.
4. **Admin Marker Spoofing**: Non-admin user writes `/admins/{uid}` -> DENIED.
5. **Cross-User PII Read**: Puskesmas user A attempts `getDoc(doc(db, 'users', 'userB', 'private', 'info'))` -> DENIED.
6. **Cross-Puskesmas Case Listing**: Puskesmas A user lists `/cases` without matching ownership or non-empty `puskesmasId` -> DENIED.
7. **Shadow / Ghost Field Injection**: User creates `/cases/case-99` with extra field `isSuperAdmin: true` -> DENIED.
8. **Identity Spoofing on Case Create**: Puskesmas A user creates `/cases/case-99` with `reportedByUserId: 'someone-else'` -> DENIED.
9. **Terminal State Tampering**: Puskesmas officer updates `/cases/case-verified` whose `verificationStatus == 'Terverifikasi'` -> DENIED.
10. **Verification Escalation by Puskesmas**: Puskesmas officer updates `/cases/case-pending` setting `verificationStatus: 'Terverifikasi'` -> DENIED.
11. **Path ID Poisoning**: User attempts write to `/cases/invalid..id$$123` or 200-char ID -> DENIED.
12. **Client Timestamp Forgery / Immutable Field Mutation**: User updates `/cases/case-1` changing `createdAt` or passing stale `updatedAt` -> DENIED.
13. **Empty `puskesmasId` Cross-Tenant Match (`'' == ''`)**: Self-registered user with `puskesmasId: ''` updates unassigned `/wilayah_kelurahan/{id}` or another user's `/cases/{id}` -> DENIED.
14. **Unauthenticated Username Registry Enumeration**: Anonymous client calls `getDoc(doc(db, 'usernames', 'super_admin'))` -> DENIED.
15. **Cross-User Case Delete**: User in same facility tries deleting a case created by another `reportedByUserId` -> DENIED.
