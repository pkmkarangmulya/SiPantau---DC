# Firestore Security Specification (Phase 0)

## 1. Data Invariants

1. **Email-Verified Identity & No Self-Escalation**:
   - All authenticated writes and PII reads require `request.auth != null && request.auth.token.email_verified == true`.
   - Regular users cannot create or update `/users/{userId}` with `role == 'dinkes'` or modify `/admins/{userId}` or `/officer_accounts/{accountId}`.
   - Only the bootstrapped Dinkes administrator (`rizkinurul71@gmail.com`, verified) or existing `/admins/{uid}` documents hold `isAdmin()`.
2. **PII Isolation & Public Beranda Safety**:
   - User PII (`email`, `nip`, `phone`) is stored strictly in `/users/{userId}/private/{docId}` and readable/writable only by `isOwner(userId)` or `isAdmin()`. Officer directory `/officer_accounts` is `isAdmin()` only; `/account_invites/{inviteId}` `get` is strictly `isAdmin()` or matching verified email (`existing().email == request.auth.token.email`).
   - Patient PII in `/cases/{caseId}` (`nik`, `namaPasien`, `alamat`, `rtRw`, PE contacts) is readable/listable ONLY by `isAdmin()` or verified Puskesmas/RS officers matched by facility/reporter.
   - Public Beranda reads de-identified summaries from `/public_cases/{caseId}` (zero PII fields), `/app_settings/global`, `/portal_logos`, `/media_items`, `/kabupaten_kota`, `/wilayah_kecamatan`, `/wilayah_kelurahan`, `/puskesmas`, and `/sync_manifest/state`, with `allow list` strictly bounded via `request.query.limit <= MAX` (or `isAdmin()`).
3. **Referential & Temporal Integrity**:
   - On `/cases/{caseId}` and `/public_cases/{caseId}` create, `reportedByUserId == request.auth.uid`, `createdAt == request.time`, `updatedAt == request.time`, and referenced `/puskesmas/{puskesmasId}` must exist.
   - Non-admin case updates are locked once `verificationStatus == 'Terverifikasi'` (Terminal State Locking) and cannot mutate `reportedByUserId`, `createdAt`, `puskesmasId`, or escalate `verificationStatus` to `'Terverifikasi'`.
4. **Action-Based Updates & Strict Keys**:
   - Every `create` enforces `keys().hasAll(...) && keys().hasOnly(...)`.
   - Every `update` wraps `isValid[Entity](incoming())` and checks `incoming().diff(existing()).affectedKeys().hasOnly(...)`.
5. **Bounded Payloads & Path ID Hardening**:
   - All path IDs (`userId`, `caseId`, `puskesmasId`, etc.) enforce `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, `<= 128` chars) on single-document operations (`get`, `create`, `update`, `delete`).
   - Every string enforces `.size()` bounds; arrays in `pe.tindakLanjut` are bounded (`<= 4`) with `hasOnly(...)`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return `PERMISSION_DENIED`)

1. **Unauthenticated Case Read**: Unauthenticated client calls `getDoc(doc(db, 'cases', 'case-1'))` -> DENIED (Master Gate fails).
2. **Unverified Email Write**: Signed-in user with `email_verified: false` matching admin email creates `/app_settings/global` -> DENIED (`email_verified == true` enforced).
3. **Self-Role Escalation**: Non-admin user creates `/users/{uid}` with `role: 'dinkes'` -> DENIED (only `'puskesmas'` allowed on self-create; `'dinkes'` requires `isAdmin()`).
4. **Admin Marker Spoofing**: Non-admin user writes `/admins/{uid}` -> DENIED (`allow create, update, delete: if isAdmin()`).
5. **Cross-User PII Read**: Puskesmas user A attempts `getDoc(doc(db, 'users', 'userB', 'private', 'info'))` -> DENIED (`isOwner || isAdmin`).
6. **Cross-Puskesmas Case Listing**: Puskesmas A user lists `/cases` without matching `puskesmasId == getUserPuskesmasId()` -> DENIED (`allow list` enforces `resource.data.puskesmasId == getUserPuskesmasId()`).
7. **Shadow / Ghost Field Injection**: User creates `/cases/case-99` with extra field `isSuperAdmin: true` -> DENIED (`keys().hasOnly(...)` rejects ghost fields).
8. **Identity Spoofing on Case Create**: Puskesmas A user creates `/cases/case-99` with `reportedByUserId: 'someone-else'` -> DENIED (`incoming().reportedByUserId == request.auth.uid`).
9. **Terminal State Tampering**: Puskesmas officer updates `/cases/case-verified` whose `verificationStatus == 'Terverifikasi'` -> DENIED (Terminal State Locking).
10. **Verification Escalation by Puskesmas**: Puskesmas officer updates `/cases/case-pending` setting `verificationStatus: 'Terverifikasi'` -> DENIED (Tiered Identity `affectedKeys().hasOnly(...)` forbids verification fields).
11. **Path ID Poisoning**: User attempts write to `/cases/invalid..id$$123` or 200-char ID -> DENIED (`isValidId(caseId)` regex & size check).
12. **Client Timestamp Forgery / Immutable Field Mutation**: User updates `/cases/case-1` changing `createdAt` or passing stale `updatedAt` instead of `request.time` -> DENIED (`incoming().createdAt == existing().createdAt && incoming().updatedAt == request.time`).

## 3. Verification Runner

See `firestore.rules.test.ts` for the structured verification suite covering the 12 adversarial payloads above.
